import { createPublicClient, formatEther, http, parseEther } from 'viem';
import { defineChain } from 'viem';

export const ARC_TESTNET_CHAIN_ID = 5042002;
export const DEFAULT_ARC_RPC_URL = process.env.ARC_RPC_URL || 'https://arc-testnet.rpc.thirdweb.com';

const arcTestnet = defineChain({
  id: ARC_TESTNET_CHAIN_ID,
  name: 'Arc Testnet',
  network: 'arc-testnet',
  nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
  rpcUrls: {
    default: { http: [DEFAULT_ARC_RPC_URL] },
    public: { http: [DEFAULT_ARC_RPC_URL] },
  },
  testnet: true,
});

export function parseArcAmount(value: string) {
  return parseEther(value);
}

export function formatArcAmount(value: bigint) {
  return formatEther(value);
}

export function normalizeRpcUrl(value: string) {
  return value.startsWith('http://') || value.startsWith('https://') ? value : `https://${value}`;
}

export async function getArcBalance(rpcUrl: string, address: string) {
  const client = createPublicClient({
    chain: arcTestnet,
    transport: http(normalizeRpcUrl(rpcUrl)),
  });

  return client.getBalance({ address: address as `0x${string}` });
}
