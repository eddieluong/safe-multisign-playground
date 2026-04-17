import { useCallback, useEffect, useState } from 'react';
import { useAccount } from 'wagmi';

import type { SafeClients } from '../safe/clients';
import { buildSafeWebUrl } from '../safe/clients';

interface Props {
  clients: SafeClients | null;
  safeAddress: string;
  threshold: number;
  refreshKey: number;
}

interface PendingTx {
  safeTxHash: string;
  to: string;
  value: string;
  data: string;
  nonce: number;
  confirmationsCount: number;
  isExecuted: boolean;
  confirmations: { owner: string }[];
}

export function PendingTransactions({
  clients,
  safeAddress,
  threshold,
  refreshKey,
}: Props) {
  const { address: signerAddress } = useAccount();
  const [txs, setTxs] = useState<PendingTx[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyHash, setBusyHash] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!clients || !safeAddress) return;
    setLoading(true);
    setError(null);
    try {
      const res = await clients.apiKit.getPendingTransactions(safeAddress);
      const mapped: PendingTx[] = (res.results || []).map((tx: any) => ({
        safeTxHash: tx.safeTxHash,
        to: tx.to,
        value: tx.value,
        data: tx.data,
        nonce: tx.nonce,
        confirmationsCount: tx.confirmations?.length || 0,
        isExecuted: tx.isExecuted,
        confirmations: tx.confirmations || [],
      }));
      setTxs(mapped);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [clients, safeAddress]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const confirm = async (safeTxHash: string) => {
    if (!clients || !signerAddress) return;
    setBusyHash(safeTxHash);
    setError(null);
    try {
      const signature = await clients.protocolKit.signHash(safeTxHash);
      await clients.apiKit.confirmTransaction(safeTxHash, signature.data);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyHash(null);
    }
  };

  const execute = async (safeTxHash: string) => {
    if (!clients) return;
    setBusyHash(safeTxHash);
    setError(null);
    try {
      const safeTx = await clients.apiKit.getTransaction(safeTxHash);
      const txResponse = await clients.protocolKit.executeTransaction(
        safeTx as any,
      );
      const hash =
        (txResponse.transactionResponse as any)?.hash ||
        (txResponse as any).hash ||
        'unknown';
      alert(`Đã gửi tx execute lên chain. Hash: ${hash}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyHash(null);
    }
  };

  if (!clients) return null;

  return (
    <div className='card'>
      <div className='card-header'>
        <h3>2. Pending Transactions</h3>
        <button onClick={load} disabled={loading} className='secondary'>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {error && <p className='error'>Lỗi: {error}</p>}

      {txs.length === 0 && !loading && (
        <p className='hint'>Không có pending tx nào. Tạo 1 cái ở trên đi!</p>
      )}

      {txs.map((tx) => {
        const alreadySigned =
          signerAddress &&
          tx.confirmations.some(
            (c) => c.owner.toLowerCase() === signerAddress.toLowerCase(),
          );
        const canExecute = tx.confirmationsCount >= threshold;
        const busy = busyHash === tx.safeTxHash;

        return (
          <div key={tx.safeTxHash} className='tx-item'>
            <div className='row'>
              <span className='label'>Nonce:</span>
              <span>{tx.nonce}</span>
            </div>
            <div className='row'>
              <span className='label'>To:</span>
              <code>{tx.to}</code>
            </div>
            <div className='row'>
              <span className='label'>Value:</span>
              <span>{(Number(tx.value) / 1e18).toFixed(6)} ETH</span>
            </div>
            <div className='row'>
              <span className='label'>Confirmations:</span>
              <span>
                {tx.confirmationsCount} / {threshold}
              </span>
            </div>
            <div className='row'>
              <span className='label'>Hash:</span>
              <code className='small'>{tx.safeTxHash}</code>
            </div>

            <div className='actions'>
              {!alreadySigned && !canExecute && (
                <button onClick={() => confirm(tx.safeTxHash)} disabled={busy}>
                  {busy ? 'Signing…' : 'Confirm (sign)'}
                </button>
              )}
              {alreadySigned && !canExecute && (
                <span className='hint'>Bạn đã ký ✓</span>
              )}
              {canExecute && (
                <button onClick={() => execute(tx.safeTxHash)} disabled={busy}>
                  {busy ? 'Executing…' : 'Execute on-chain'}
                </button>
              )}
              <a
                href={buildSafeWebUrl(safeAddress, tx.safeTxHash)}
                target='_blank'
                rel='noreferrer'
              >
                Xem trên Safe ↗
              </a>
            </div>
          </div>
        );
      })}
    </div>
  );
}
