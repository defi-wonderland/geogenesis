'use client';

import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import * as React from 'react';

import { Provider as JotaiProvider } from 'jotai';
import dynamic from 'next/dynamic';
import { CookiesProvider } from 'react-cookie';

import { ReactQueryProvider } from './query-client';
import { SentryUserIdentifier } from './sentry-user-identifier';
import { DiffProvider } from './state/diff-store';
import { store } from './state/jotai-store';
import { StatusBarContextProvider } from './state/status-bar-store';
import { SyncEngineProvider } from './sync/use-sync-engine';

const LazyPrivyProvider = dynamic(() => import('./wallet/privy').then(m => ({ default: m.PrivyProvider })), {
  ssr: false,
});

const LazyWalletProvider = dynamic(() => import('./wallet').then(m => ({ default: m.WalletProvider })), {
  ssr: false,
});

// Skip the Privy provider in local-dev mode — local stack has no Privy/Pimlico,
// and wallet.tsx swaps in an injected (MetaMask) wagmi config.
const skipPrivy = process.env.NEXT_PUBLIC_IS_LOCAL_DEV === 'true';

interface Props {
  children: React.ReactNode;
}

function MaybePrivy({ children }: { children: React.ReactNode }) {
  if (skipPrivy) return <>{children}</>;
  return <LazyPrivyProvider>{children}</LazyPrivyProvider>;
}

export function Providers({ children }: Props) {
  return (
    <CookiesProvider>
      <MaybePrivy>
        <ReactQueryProvider>
          <LazyWalletProvider>
            <SentryUserIdentifier />
            <JotaiProvider store={store}>
              <SyncEngineProvider>
                <StatusBarContextProvider>
                  <DiffProvider>{children}</DiffProvider>
                </StatusBarContextProvider>
                {process.env.NEXT_PUBLIC_DISABLE_RQ_DEVTOOLS !== '1' && <ReactQueryDevtools initialIsOpen={false} />}
              </SyncEngineProvider>
            </JotaiProvider>
          </LazyWalletProvider>
        </ReactQueryProvider>
      </MaybePrivy>
    </CookiesProvider>
  );
}
