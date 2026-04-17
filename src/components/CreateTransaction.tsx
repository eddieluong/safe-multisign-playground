import { useState } from 'react';
import { useAccount } from 'wagmi';
import {
  OperationType,
  type MetaTransactionData,
} from '@safe-global/types-kit';
import { parseEther } from 'viem';

import type { SafeClients } from '../safe/clients';
import { buildSafeWebUrl } from '../safe/clients';

interface Props {
  clients: SafeClients | null;
  safeAddress: string;
  onProposed: () => void;
}

interface Result {
  safeTxHash: string;
  safeWebUrl: string;
  nonce: number;
}

export function CreateTransaction({ clients, safeAddress, onProposed }: Props) {
  const { address: signerAddress } = useAccount();
  const [to, setTo] = useState('');
  const [value, setValue] = useState('0.0001');
  const [data, setData] = useState('0x');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const propose = async () => {
    if (!clients || !signerAddress) return;
    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const metaTx: MetaTransactionData = {
        to,
        value: parseEther(value).toString(),
        data: data || '0x',
        operation: OperationType.Call,
      };

      const safeTransaction = await clients.protocolKit.createTransaction({
        transactions: [metaTx],
      });

      const safeTxHash =
        await clients.protocolKit.getTransactionHash(safeTransaction);
      const signature = await clients.protocolKit.signHash(safeTxHash);

      await clients.apiKit.proposeTransaction({
        safeAddress,
        safeTransactionData: safeTransaction.data,
        safeTxHash,
        senderAddress: signerAddress,
        senderSignature: signature.data,
      });

      setResult({
        safeTxHash,
        safeWebUrl: buildSafeWebUrl(safeAddress, safeTxHash),
        nonce: Number(safeTransaction.data.nonce),
      });
      onProposed();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const disabled = !clients || !signerAddress || !to || submitting;

  return (
    <div className='card'>
      <h3>1. Propose Transaction</h3>
      <p className='hint'>
        Tạo 1 giao dịch (transfer ETH hoặc call contract), ký off-chain và đẩy
        lên Safe Transaction Service. Bước này KHÔNG tốn gas.
      </p>

      <div className='form-group'>
        <label>To (recipient hoặc contract address)</label>
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder='0x...'
        />
      </div>

      <div className='form-group'>
        <label>Value (ETH)</label>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder='0.0001'
        />
      </div>

      <div className='form-group'>
        <label>Data (hex, để "0x" nếu chỉ transfer)</label>
        <input
          value={data}
          onChange={(e) => setData(e.target.value)}
          placeholder='0x'
        />
      </div>

      <button onClick={propose} disabled={disabled}>
        {submitting ? 'Đang propose…' : 'Sign & Propose'}
      </button>

      {error && <p className='error'>Lỗi: {error}</p>}

      {result && (
        <div className='result'>
          <p>
            <strong>Đã propose!</strong>
          </p>
          <p>
            <span className='label'>safeTxHash:</span>
            <br />
            <code>{result.safeTxHash}</code>
          </p>
          <p>
            <span className='label'>Nonce:</span> {result.nonce}
          </p>
          <p>
            <a href={result.safeWebUrl} target='_blank' rel='noreferrer'>
              Mở trên Safe Web App ↗
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
