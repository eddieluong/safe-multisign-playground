import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { baseSepolia } from 'wagmi/chains';

export const SAFE_TX_SERVICE_CHAIN_ID = baseSepolia.id;

export const wagmiConfig = getDefaultConfig({
  appName: 'Safe Multisig Playground',
  projectId: import.meta.env.VITE_WC_PROJECT_ID || 'demo-project-id',
  chains: [baseSepolia],
  ssr: false,
});
