import { MetaMaskInpageProvider } from '@metamask/providers';
import { notifyMobileConnectionSuccess } from '@/utils/connection-utils';

async function testMetaMaskConnection() {
  try {
    const { ethereum } = window;
    if (!ethereum) throw new Error('MetaMask is not installed');

    const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
    console.log('Connected accounts:', accounts);
    notifyMobileConnectionSuccess();
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testMetaMaskConnection();