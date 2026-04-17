import SafeApiKit from '@safe-global/api-kit';
import Safe from '@safe-global/protocol-kit';

import { SAFE_TX_SERVICE_CHAIN_ID } from '../wagmi';

const SAFE_API_KEY = import.meta.env.VITE_SAFE_API_KEY as string | undefined;

export interface SafeClients {
  protocolKit: Safe;
  apiKit: SafeApiKit;
}

interface InitParams {
  safeAddress: `0x${string}`;
  signerAddress: `0x${string}`;
  provider: unknown;
}

export const initSafeClients = async ({
  safeAddress,
  signerAddress,
  provider,
}: InitParams): Promise<SafeClients> => {
  const protocolKit = await Safe.init({
    provider: provider as never,
    signer: signerAddress,
    safeAddress,
  });

  const apiKit = new SafeApiKit({
    chainId: BigInt(SAFE_TX_SERVICE_CHAIN_ID),
    ...(SAFE_API_KEY ? { apiKey: SAFE_API_KEY } : {}),
  });

  return { protocolKit, apiKit };
};

export const buildSafeWebUrl = (safeAddress: string, safeTxHash?: string) => {
  const base = `https://app.safe.global/transactions/${safeTxHash ? 'tx' : 'queue'}`;
  const safeParam = `basesep:${safeAddress}`;
  if (safeTxHash) {
    return `${base}?safe=${safeParam}&id=multisig_${safeAddress}_${safeTxHash}`;
  }
  return `${base}?safe=${safeParam}`;
};
