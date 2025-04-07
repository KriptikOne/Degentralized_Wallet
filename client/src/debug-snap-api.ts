/**
 * Utility function to discover and debug available methods in the connected MetaMask snap
 */

export async function debugAvailableSnapMethods() {
  try {
    const { ethereum } = window;
    if (!ethereum) {
      console.error('MetaMask not installed');
      return null;
    }

    // First check if snap is connected
    const SNAP_ID = 'npm:@doggyfi-official/kobosu';
    const snaps = await ethereum.request({ method: 'wallet_getSnaps' });
    
    if (!snaps || !snaps[SNAP_ID]) {
      console.error('Snap not installed. Please connect first.');
      return null;
    }

    console.log('🔍 Attempting to discover available snap methods...');

    // Try to get the snap's RPC capabilities if available
    try {
      const capabilities = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: { method: 'getCapabilities', params: {} }
        }
      });
      
      console.log('✅ Snap capabilities:', capabilities);
      return capabilities;
    } catch (capError) {
      console.warn('Failed to get capabilities, not supported:', capError);
    }

    // Try to get the snap state to see what's inside
    try {
      const state = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: { method: 'getState', params: {} }
        }
      });
      
      console.log('✅ Snap state:', state);
      
      // If we have state, try to look for method names in it
      if (state) {
        console.log('🔍 Looking for potential methods based on state keys...');
        const potentialMethods = Object.keys(state).filter(key => 
          typeof key === 'string' && 
          !key.startsWith('_') && 
          !['private', 'secret', 'seed', 'key'].some(term => key.includes(term))
        );
        
        console.log('Potential methods based on state:', potentialMethods);
      }
      
      return state;
    } catch (stateError) {
      console.warn('Failed to get snap state:', stateError);
    }

    // Try to get various standard methods that might exist
    const testMethods = [
      'hello', 'getAddress', 'getAddresses', 'getDogecoinAddress', 
      'getBalance', 'getBalances', 'getDogecoinBalance',
      'getUtxos', 'getUnspents', 'getUtxoData',
      'listMethods', 'getMethods', 'getRpcMethods'
    ];
    
    console.log('🔬 Testing standard methods that might exist...');
    
    const results: Record<string, any> = {};
    for (const method of testMethods) {
      try {
        const result = await ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: SNAP_ID,
            request: { method, params: {} }
          }
        });
        
        console.log(`✅ Method "${method}" exists and returned:`, result);
        results[method] = result;
      } catch (methodError) {
        // If it's a specific error about method not found, log it clearly
        const error = methodError as Error;
        if (error?.message?.includes('Method not found')) {
          console.log(`❌ Method "${method}" does not exist`);
        } else {
          console.log(`⚠️ Method "${method}" exists but error:`, error);
          results[method] = { error: error.message || String(error) };
        }
      }
    }
    
    return results;
  } catch (error) {
    console.error('Failed to debug snap methods:', error);
    return null;
  }
}

// Function that checks Kobosu snap metadata
export async function getKobosuSnapInfo() {
  try {
    const { ethereum } = window;
    if (!ethereum) {
      console.error('MetaMask not installed');
      return null;
    }

    // Get all snaps
    const snaps = await ethereum.request({ method: 'wallet_getSnaps' });
    
    // Find the Kobosu snap
    const SNAP_ID = 'npm:@doggyfi-official/kobosu';
    const kobosuSnap = snaps[SNAP_ID];
    
    if (!kobosuSnap) {
      console.error('Kobosu snap not found. Please install and connect first.');
      return null;
    }
    
    console.log('📦 Kobosu snap metadata:', kobosuSnap);
    console.log('Version:', kobosuSnap.version);
    console.log('Website:', kobosuSnap.website);
    
    return kobosuSnap;
  } catch (error) {
    console.error('Failed to get Kobosu snap info:', error);
    return null;
  }
}

// Add to window for console access
declare global {
  interface Window {
    debugSnapMethods: () => Promise<any>;
    getKobosuInfo: () => Promise<any>;
  }
}

// Make these functions available globally
window.debugSnapMethods = debugAvailableSnapMethods;
window.getKobosuInfo = getKobosuSnapInfo;

// Export for module usage
export default {
  debugAvailableSnapMethods,
  getKobosuSnapInfo
};