import { useState } from 'react';
import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi';
import { dogechain, mainnet } from 'viem/chains';
import { useAccount, useConnect, useDisconnect } from 'wagmi';

// Configure Web3Modal
const metadata = {
  name: 'DoggyFi Wallet',
  description: 'Dogecoin Wallet DApp',
  url: window.location.origin,
  icons: ['https://avatars.githubusercontent.com/u/37784886']
};

const chains = [dogechain, mainnet];
const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;

if (!projectId) {
  throw new Error("Please add your WalletConnect project ID to the environment variables.");
}

// Create wagmi config
const wagmiConfig = defaultWagmiConfig({
  chains,
  projectId,
  metadata,
  featuredWalletIds: [
    'c57ca95b47569778a828d19178114f4db188b89b763c899ba0be274e97267d96', // Crypto.com DeFi Wallet
    '225affb176778569276e484e1b92637ad061b01e13a048b35a9d280c3b58970f', // MyDoge Wallet
    '4622a2b2d6af1c9844944291e5e7351a6aa24cd7b23099efac1b2fd875da31a0', // Trust Wallet
    'fd20dc426fb37566d803205b19bbc1d4096b248ac04548e3cfb6b3a38bd033aa', // Coinbase Wallet
  ],
  includeWalletIds: [
    'c57ca95b47569778a828d19178114f4db188b89b763c899ba0be274e97267d96', // Crypto.com DeFi Wallet
    '225affb176778569276e484e1b92637ad061b01e13a048b35a9d280c3b58970f', // MyDoge Wallet
  ],
});

// Initialize web3modal
createWeb3Modal({
  wagmiConfig,
  projectId,
  chains,
  defaultChain: dogechain,
  themeMode: 'light',
  themeVariables: {
    '--w3m-font-family': 'inter, sans-serif',
    '--w3m-accent-color': '#FF9300', // Dogecoin orange
  },
});

export function useWalletConnect() {
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { address, isConnected } = useAccount();
  const [error, setError] = useState<string | null>(null);

  const connectWallet = async () => {
    try {
      setError(null);
      await connect();
      window.location.reload(); // Force refresh to update UI state
    } catch (e) {
      console.error('Error connecting wallet:', e);
      setError('Failed to connect wallet');
    }
  };

  const disconnectWallet = async () => {
    try {
      await disconnect();
      setError(null);
      window.location.reload(); // Force refresh to update UI state
    } catch (e) {
      console.error('Error disconnecting wallet:', e);
      setError('Failed to disconnect wallet');
    }
  };

  return {
    connectWallet,
    disconnectWallet,
    isConnected,
    address,
    error,
    connectors
  };
}