import { getGeoChain } from '@geogenesis/auth/server';

import { Environment } from '../environment';

const chainId = Environment.getConfig().chainId;

const networkForChain = (id: typeof chainId): 'TESTNET' | 'MAINNET' | 'LOCAL' => {
  if (id === '19411') return 'TESTNET';
  if (id === '1337') return 'LOCAL';
  return 'MAINNET';
};

export const GEOGENESIS = getGeoChain(networkForChain(chainId), Environment.getConfig().rpc);
