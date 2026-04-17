import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';

import { SafeInfo } from './components/SafeInfo';
import { CreateTransaction } from './components/CreateTransaction';
import { PendingTransactions } from './components/PendingTransactions';
import type { SafeClients } from './safe/clients';
import './App.css';

interface SafeData {
  threshold: number;
}

function App() {
  const { isConnected } = useAccount();
  const [safeAddressInput, setSafeAddressInput] = useState('');
  const [safeAddress, setSafeAddress] = useState<`0x${string}` | ''>('');
  const [clients, setClients] = useState<SafeClients | null>(null);
  const [info, setInfo] = useState<SafeData | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSafe = () => {
    const trimmed = safeAddressInput.trim();
    if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
      setSafeAddress(trimmed as `0x${string}`);
    } else {
      alert('Safe address không hợp lệ');
    }
  };

  return (
    <div className='app'>
      <header>
        <h1>Safe Multisig Playground</h1>
        <p className='subtitle'>
          Base Sepolia · học flow propose → confirm → execute
        </p>
        <ConnectButton />
      </header>

      {!isConnected && (
        <div className='card'>
          <p>Connect ví trước để bắt đầu.</p>
        </div>
      )}

      {isConnected && (
        <>
          <div className='card'>
            <h3>0. Load Safe</h3>
            <p className='hint'>
              Nhập địa chỉ Safe (Base Sepolia). Ví đang connect phải là 1 trong
              các owner để propose / sign / execute.
            </p>
            <div className='form-group'>
              <label>Safe Address</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={safeAddressInput}
                  onChange={(e) => setSafeAddressInput(e.target.value)}
                  placeholder='0x...'
                />
                <button onClick={loadSafe}>Load</button>
              </div>
            </div>
          </div>

          <SafeInfo
            safeAddress={safeAddress}
            onClientsReady={setClients}
            onInfoLoaded={(data) =>
              setInfo(data ? { threshold: data.threshold } : null)
            }
          />

          {clients && info && (
            <>
              <CreateTransaction
                clients={clients}
                safeAddress={safeAddress}
                onProposed={() => setRefreshKey((k) => k + 1)}
              />
              <PendingTransactions
                clients={clients}
                safeAddress={safeAddress}
                threshold={info.threshold}
                refreshKey={refreshKey}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}

export default App;
