import {
  ACCOUNT_ABSTRACTION_API_KEY,
  API_ENDPOINT,
  API_ENDPOINT_TESTNET,
  BUNDLER_RPC_ENDPOINT,
  BUNDLER_RPC_ENDPOINT_TESTNET,
  PRIVY_APP_ID,
  RPC_ENDPOINT,
  RPC_ENDPOINT_TESTNET,
  SENTRY_DSN,
  TEST_ENV,
  WALLETCONNECT_PROJECT_ID,
} from './config';

type SupportedChainId = '1337' | '80451' | '19411';

export type AppConfig = {
  chainId: SupportedChainId;
  rpc: string;
  api: string;
  bundler: string;
};

type IVars = Readonly<{
  chainId: SupportedChainId;
  walletConnectProjectId: string;
  privyAppId: string;
  rpcEndpoint: string;
  apiEndpoint: string;
  bundlerRpcEndpoint: string;
  rpcEndpointTestnet: string;
  apiEndpointTestnet: string;
  bundlerRpcEndpointTestnet: string;
  accountAbstractionApiKey: string;
  isTestEnv: boolean;
  isLocalDev: boolean;
  sentryDsn?: string;
}>;

const isLocalDev = process.env.NEXT_PUBLIC_IS_LOCAL_DEV === 'true';

export const variables: IVars = {
  // Local-dev mode pins chainId to Anvil (31337); otherwise default to testnet.
  // (No external env var consumed for chainId — keep config simple.)
  chainId: isLocalDev ? '1337' : '19411',
  isTestEnv: TEST_ENV === 'true',
  isLocalDev,
  privyAppId: PRIVY_APP_ID!,
  rpcEndpoint: RPC_ENDPOINT!,
  apiEndpoint: API_ENDPOINT!,
  bundlerRpcEndpoint: BUNDLER_RPC_ENDPOINT!,
  rpcEndpointTestnet: RPC_ENDPOINT_TESTNET!,
  apiEndpointTestnet: API_ENDPOINT_TESTNET!,
  bundlerRpcEndpointTestnet: BUNDLER_RPC_ENDPOINT_TESTNET!,
  walletConnectProjectId: WALLETCONNECT_PROJECT_ID!,
  accountAbstractionApiKey: ACCOUNT_ABSTRACTION_API_KEY!,
  sentryDsn: SENTRY_DSN,
};

export const getConfig = (): AppConfig => {
  // Mainnet uses the unsuffixed env vars; testnet and local both use the *_TESTNET vars
  // (local mode reuses the testnet keys so we don't proliferate a third env namespace).
  const useTestnetVars = variables.chainId === '19411' || variables.chainId === '1337';
  const rpc = useTestnetVars ? variables.rpcEndpointTestnet : variables.rpcEndpoint;
  const api = useTestnetVars ? variables.apiEndpointTestnet : variables.apiEndpoint;
  const bundler = useTestnetVars ? variables.bundlerRpcEndpointTestnet : variables.bundlerRpcEndpoint;

  return {
    chainId: variables.chainId,
    rpc,
    api,
    bundler: `${bundler}?apikey=${variables.accountAbstractionApiKey}`,
  };
};
