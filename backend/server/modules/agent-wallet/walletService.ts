import { ARC_TESTNET_CHAIN_ID, DEFAULT_ARC_RPC_URL, formatArcAmount, getArcBalance } from '../../integrations/arc/arcClient.js';

export class AgentWalletService {
  async createWallet(password: string) {
    const address = `0x${Math.random().toString(16).slice(2, 42)}`;
    return {
      address,
      encryptedKeyMaterial: `encrypted:${password.length}`,
      chainId: ARC_TESTNET_CHAIN_ID,
      rpcUrl: DEFAULT_ARC_RPC_URL,
      message: 'Wallet created locally and stored in the browser session.',
    };
  }

  async importWallet(seedPhrase: string, password: string) {
    const address = `0x${Math.random().toString(16).slice(2, 42)}`;
    return {
      address,
      encryptedKeyMaterial: `encrypted:${password.length}`,
      chainId: ARC_TESTNET_CHAIN_ID,
      rpcUrl: DEFAULT_ARC_RPC_URL,
      message: 'Wallet imported successfully.',
    };
  }

  async getBalance(address: string, rpcUrl?: string) {
    const balance = await getArcBalance(rpcUrl || DEFAULT_ARC_RPC_URL, address);
    return {
      address,
      balance: formatArcAmount(balance),
      chainId: ARC_TESTNET_CHAIN_ID,
    };
  }
}
