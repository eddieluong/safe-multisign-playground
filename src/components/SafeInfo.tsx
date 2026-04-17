import { useEffect, useState } from 'react';
import { useAccount } from 'wagmi';

import { initSafeClients, type SafeClients } from '../safe/clients';

interface SafeInfoData {
  address: string;
  owners: string[];
  threshold: number;
  nonce: number;
  balance: string;
}

interface Props {
  safeAddress: `0x${string}` | '';
  onClientsReady: (clients: SafeClients | null) => void;
  onInfoLoaded: (info: SafeInfoData | null) => void;
}

export function SafeInfo({ safeAddress, onClientsReady, onInfoLoaded }: Props) {
  const { address: signerAddress, connector } = useAccount();
  const [info, setInfo] = useState<SafeInfoData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!safeAddress || !signerAddress || !connector) {
      setInfo(null);
      onInfoLoaded(null);
      onClientsReady(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const provider = await connector.getProvider();
        const clients = await initSafeClients({
          safeAddress,
          signerAddress: signerAddress as `0x${string}`,
          provider,
        });

        const [owners, threshold, nonce, balance] = await Promise.all([
          clients.protocolKit.getOwners(),
          clients.protocolKit.getThreshold(),
          clients.protocolKit.getNonce(),
          clients.protocolKit.getBalance(),
        ]);

        if (cancelled) return;

        const data: SafeInfoData = {
          address: safeAddress,
          owners,
          threshold,
          nonce,
          balance: balance.toString(),
        };
        setInfo(data);
        onInfoLoaded(data);
        onClientsReady(clients);
      } catch (e) {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        onInfoLoaded(null);
        onClientsReady(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [safeAddress, signerAddress, connector]);

  if (!safeAddress)
    return <p style={{ color: '#888' }}>Nhập Safe address để load info.</p>;
  if (loading) return <p>Đang load Safe info…</p>;
  if (error) return <p style={{ color: 'crimson' }}>Lỗi: {error}</p>;
  if (!info) return null;

  const isOwner = signerAddress
    ? info.owners.some((o) => o.toLowerCase() === signerAddress.toLowerCase())
    : false;

  return (
    <div className='card'>
      <h3>Safe Info</h3>
      <div className='row'>
        <span className='label'>Address:</span>
        <code>{info.address}</code>
      </div>
      <div className='row'>
        <span className='label'>Threshold:</span>
        <span>
          {info.threshold} / {info.owners.length}
        </span>
      </div>
      <div className='row'>
        <span className='label'>Nonce:</span>
        <span>{info.nonce}</span>
      </div>
      <div className='row'>
        <span className='label'>Balance:</span>
        <span>{(Number(info.balance) / 1e18).toFixed(6)} ETH</span>
      </div>
      <div className='row'>
        <span className='label'>Owners:</span>
        <ul>
          {info.owners.map((o) => (
            <li key={o}>
              <code>{o}</code>
              {signerAddress?.toLowerCase() === o.toLowerCase() && (
                <strong> (you)</strong>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className='row'>
        <span className='label'>Bạn là owner?</span>
        <span>{isOwner ? 'Có ✓' : 'Không'}</span>
      </div>
    </div>
  );
}
