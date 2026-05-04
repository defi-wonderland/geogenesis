'use client';

import { useWalletClient } from '@geogenesis/auth';
import { useQuery } from '@tanstack/react-query';

import { useEffect } from 'react';

import { useCookies } from 'react-cookie';

import { Cookie, WALLET_ADDRESS } from '../cookie';
import { Environment } from '../environment';
import { GEOGENESIS } from '../wallet/geo-chain';

const isLocalDev = process.env.NEXT_PUBLIC_IS_LOCAL_DEV === 'true';

// Shape consumers (use-create-personal-space, use-publish, use-deploy-space, etc.) rely on:
//   smartAccount.account.address: 0x{string}
//   smartAccount.sendUserOperation({ calls: [{ to, value, data }] }) -> Hex tx hash
//   smartAccount.sendTransaction({ to, data, value? }) -> Hex tx hash
type SmartAccountLike = {
  account: { address: `0x${string}` };
  sendUserOperation: (args: {
    calls: { to: `0x${string}`; value: bigint; data: `0x${string}` }[];
  }) => Promise<`0x${string}`>;
  sendTransaction: (args: {
    to: `0x${string}`;
    data: `0x${string}`;
    value?: bigint;
  }) => Promise<`0x${string}`>;
};

function useRealSmartAccount() {
  const { data: walletClient, isLoading: isLoadingWallet } = useWalletClient();
  const [cookies] = useCookies([WALLET_ADDRESS]);

  const { data: smartAccount, isLoading } = useQuery({
    queryKey: ['smart-account', walletClient?.account.address, cookies.walletAddress],
    queryFn: async () => {
      if (!walletClient) {
        return null;
      }

      const config = Environment.getConfig();

      const { generateSmartAccount } = await import('@geogenesis/auth/account');

      const smartAccount = await generateSmartAccount({
        bundlerUrl: config.bundler,
        rpcUrl: config.rpc,
        chain: GEOGENESIS,
        walletClient,
      });

      if (!cookies.walletAddress || cookies.walletAddress !== smartAccount.account.address) {
        // We set a cookie with the connected user's address so we can fetch data while on the
        // server associated with the user. Since no data in Geo Genesis is private and all
        // permissions are onchain this is safe if someone decides to mess with the cookies.
        await Cookie.onConnectionChange({ type: 'connect', address: smartAccount.account.address });
      }

      return smartAccount;
    },
  });

  return { smartAccount: smartAccount ?? null, isLoading: isLoading || isLoadingWallet };
}

// Local-dev shim: in place of an ERC-4337 smart account, expose the connected EOA
// (browser-extension wallet) with a sendUserOperation impl that submits each call
// as a direct EOA transaction. There is no AA, no Pimlico, no bundler.
//
// Most consumers issue a single call per operation; for multi-call ops we submit
// sequentially and return the LAST tx hash. Atomicity is lost vs. real AA, which
// is acceptable for local-dev validation.
function useLocalDevSmartAccount(): { smartAccount: SmartAccountLike | null; isLoading: boolean } {
  const { data: walletClient, isLoading: isLoadingWallet } = useWalletClient();
  const [cookies] = useCookies([WALLET_ADDRESS]);

  const address = walletClient?.account.address;

  if (typeof window !== 'undefined') {
    // eslint-disable-next-line no-console
    console.log('[smart-account/local] state', {
      hasWalletClient: !!walletClient,
      address,
      walletChainId: walletClient?.chain?.id,
      isLoadingWallet,
    });
  }

  // Mirror the real path's cookie-sync side effect so SSR-side queries can find the user.
  useEffect(() => {
    if (!address) return;
    if (cookies.walletAddress !== address) {
      Cookie.onConnectionChange({ type: 'connect', address });
    }
  }, [address, cookies.walletAddress]);

  if (!walletClient || !address) {
    return { smartAccount: null, isLoading: isLoadingWallet };
  }

  const smartAccount: SmartAccountLike = {
    account: { address },
    sendUserOperation: async ({ calls }) => {
      let last: `0x${string}` | undefined;
      for (const call of calls) {
        last = await walletClient.sendTransaction({
          to: call.to,
          value: call.value,
          data: call.data,
        });
      }
      if (!last) throw new Error('useLocalDevSmartAccount.sendUserOperation: no calls supplied');
      return last;
    },
    sendTransaction: async ({ to, data, value }) =>
      walletClient.sendTransaction({ to, data, value: value ?? 0n }),
  };

  return { smartAccount, isLoading: isLoadingWallet };
}

export function useSmartAccount() {
  // Static dispatch — `isLocalDev` is resolved at module init from process.env, so
  // both branches are stable across renders and rules-of-hooks holds.
  return isLocalDev ? useLocalDevSmartAccount() : useRealSmartAccount();
}
