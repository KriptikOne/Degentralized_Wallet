/**
 * DoggyFi Snap Connector
 * Implements the recommended pattern from the DoggyFi snap documentation
 * for connecting to and invoking methods on the Kobosu snap.
 */

const snapOrigin = 'npm:@doggyfi-official/kobosu';
const SNAP_VERSION = '0.1.10'; // Using the version mentioned in the docs

// Check if MetaMask Flask is installed and the DoggyFi snap is available
export const isInstalled = (): boolean => {
  return Boolean(
    window.ethereum && 
    window.ethereum.isMetaMask && 
    window.ethereum._metamask?.isUnlocked
  );
};

// Connect to MetaMask and request the DoggyFi snap
export const connectToSnap = async (): Promise<boolean> => {
  try {
    console.log('Connecting to DoggyFi Snap...');
    
    if (!window.ethereum) {
      console.error('MetaMask is not installed');
      return false;
    }
    
    // Request connection to MetaMask
    await window.ethereum.request({
      method: 'eth_requestAccounts',
    });
    
    // Request the DoggyFi snap with specific version
    await window.ethereum.request({
      method: 'wallet_requestSnaps',
      params: {
        [snapOrigin]: {
          version: SNAP_VERSION,
        },
      },
    });
    
    console.log('Successfully connected to DoggyFi Snap');
    
    // Verify we can get the snap
    const snaps = await window.ethereum.request({
      method: 'wallet_getSnaps',
    });
    
    console.log('Available snaps:', snaps);
    return Object.keys(snaps).includes(snapOrigin);
  } catch (error) {
    console.error('Failed to connect to DoggyFi Snap', error);
    return false;
  }
};

// Helper function to invoke snap RPC methods
export const invokeSnap = async <T>(
  method: string,
  params?: any
): Promise<T> => {
  try {
    const result = await window.ethereum.request({
      method: 'wallet_invokeSnap',
      params: {
        snapId: snapOrigin,
        request: {
          method: `doge_${method}`,
          params: params || undefined,
        },
      },
    });
    
    return result as T;
  } catch (error) {
    console.error(`Error invoking snap method ${method}:`, error);
    throw error;
  }
};

// Implementation of the DoggyFi snap methods according to the docs
export const DoggyFiSnap = {
  // Connect to the snap and return the address
  connect: async (): Promise<{ address: string, publicKey: string }> => {
    await connectToSnap();
    const address = await invokeSnap<string>('getAddress', { addressIndex: 0 });
    return { address, publicKey: '' };
  },
  
  // Get the Dogecoin address
  getAddress: async (addressIndex: number = 0): Promise<string> => {
    return invokeSnap<string>('getAddress', { addressIndex });
  },
  
  // Get the wallet balance
  getBalance: async (addressIndex: number = 0): Promise<string> => {
    const balance = await invokeSnap<number>('getBalance', { addressIndex });
    return balance.toString();
  },
  
  // Get transactions
  getTransactions: async (addressIndex: number = 0): Promise<any[]> => {
    return invokeSnap<any[]>('getTransactions', { addressIndex });
  },
  
  // Sign a message
  signMessage: async (message: string, addressIndex: number = 0): Promise<string> => {
    return invokeSnap<string>('signMessage', { addressIndex, message });
  },
  
  // Send Dogecoin
  sendDogecoin: async (
    toAddress: string, 
    amountInSatoshi: number, 
    addressIndex: number = 0
  ): Promise<string> => {
    return invokeSnap<string>('makeTransaction', {
      addressIndex,
      toAddress,
      amountInSatoshi,
    });
  },
  
  // Get Dunes (if applicable)
  getDunes: async (addressIndex: number = 0): Promise<any[]> => {
    try {
      return invokeSnap<any[]>('getDunesForAddress', { addressIndex });
    } catch (e) {
      console.warn('Error getting Dunes, might not be supported in this version', e);
      return [];
    }
  },
  
  // Reset snap cache 
  resetCache: async (): Promise<void> => {
    try {
      // This is a custom method, might not be in the official API
      await invokeSnap<void>('resetCache', {});
      console.log('Successfully reset snap cache');
    } catch (e) {
      console.warn('Reset cache not supported or failed', e);
    }
  },
  
  // Reconnect to the snap (to force refresh connection)
  reconnect: async (): Promise<boolean> => {
    try {
      // Request connection to MetaMask
      await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      
      // Get the existing snaps
      const existingSnaps = await window.ethereum.request({
        method: 'wallet_getSnaps',
      });
      
      // If the snap is already installed, try to reconnect
      if (Object.keys(existingSnaps).includes(snapOrigin)) {
        // First try to disconnect (if possible)
        try {
          await window.ethereum.request({
            method: 'wallet_removeSnaps',
            params: {
              [snapOrigin]: {}
            }
          });
        } catch (e) {
          console.warn('Could not remove snap, continuing anyway', e);
        }
      }
      
      // Request the snap again
      await window.ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          [snapOrigin]: {
            version: SNAP_VERSION,
          },
        },
      });
      
      console.log('Successfully reconnected to DoggyFi Snap');
      return true;
    } catch (error) {
      console.error('Failed to reconnect to DoggyFi Snap', error);
      return false;
    }
  }
};

// Export as default
export default DoggyFiSnap;