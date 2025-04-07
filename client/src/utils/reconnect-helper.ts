/**
 * MetaMask Connection Reconnection Helper
 * Helps re-establish connection to MetaMask after a mobile user returns to the app
 */

import { 
  verifyConnection, 
  markConnectionSuccessful, 
  clearPendingConnection 
} from "@/lib/connection-checker";
import { snapService } from "@/lib/snap-service";
import { hasMetaMaskExtension } from "@/lib/mobile-wallet-connector";

// Attach reconnection helpers to window for testing
declare global {
  interface Window {
    attemptReconnect: () => Promise<boolean>;
    resetConnectionState: () => void;
  }
}

// Reconnection cooldown in ms (to prevent rapid reconnection attempts)
const RECONNECT_COOLDOWN = 3000;

/**
 * Check if we're in a cooldown period
 */
function isInCooldown(): boolean {
  const lastAttempt = Number(localStorage.getItem('last_reconnect_attempt') || '0');
  return Date.now() - lastAttempt < RECONNECT_COOLDOWN;
}

/**
 * Set cooldown timestamp
 */
function setCooldown(): void {
  localStorage.setItem('last_reconnect_attempt', Date.now().toString());
}

/**
 * Check if connection needed and attempt to reconnect
 * Returns true if connection was successful, false otherwise
 */
export async function attemptReconnection(): Promise<boolean> {
  console.log('🔄 Attempting MetaMask reconnection...');
  
  // Don't attempt reconnection if in cooldown period
  if (isInCooldown()) {
    console.log('⏱️ Reconnection in cooldown period, skipping attempt');
    return false;
  }
  
  // Set cooldown to prevent rapid reconnection attempts
  setCooldown();
  
  // Check if a pending connection exists
  const pendingConnection = localStorage.getItem('pending_connection') === 'true';
  
  if (!pendingConnection) {
    console.log('ℹ️ No pending connection detected, checking connection state');
    
    // Check if we're already connected
    const alreadyConnected = hasMetaMaskExtension() && window.ethereum?.isConnected();
    if (alreadyConnected) {
      console.log('✅ Already connected to MetaMask');
      return true;
    }
  }
  
  try {
    // First try to verify if we have a valid connection without reconnecting
    const isVerified = await verifyConnection();
    
    if (!isVerified) {
      console.log('🔁 Connection not verified, attempting direct reconnection...');
      
      // Need to reconnect - try direct MetaMask connection
      if (typeof window.ethereum !== 'undefined') {
        try {
          // Request accounts to trigger MetaMask popup
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
          
          if (accounts && accounts.length > 0) {
            console.log('👤 Accounts reconnected:', accounts);
            
            // If we got accounts, try to connect the snap
            try {
              await snapService.connectSnap();
              console.log('✅ Snap reconnected successfully');
              markConnectionSuccessful();
              
              // Trigger a refresh of wallet data
              setTimeout(() => {
                console.log('🔄 Refreshing wallet data after reconnection');
                snapService.getAddress(0); // Using address index 0
              }, 500);
              
              return true;
            } catch (snapError) {
              console.error('❌ Error reconnecting snap:', snapError);
              return false;
            }
          }
          return false;
        } catch (ethError) {
          console.error('❌ Error during ethereum reconnection:', ethError);
          clearPendingConnection();
          return false;
        }
      } else {
        console.log('❌ Ethereum provider not available');
        clearPendingConnection();
        return false;
      }
    } else {
      console.log('✅ Connection verified successfully');
      markConnectionSuccessful();
      return true;
    }
  } catch (error) {
    console.error('❌ Error during reconnection attempt:', error);
    clearPendingConnection();
    return false;
  }
}

/**
 * Reset all connection state - use when completely starting over
 */
export function resetConnectionState(): void {
  console.log('🧹 Resetting all connection state');
  
  // Clear connection flags
  localStorage.removeItem('pending_connection');
  localStorage.removeItem('last_connection_timestamp');
  localStorage.removeItem('connection_error');
  localStorage.removeItem('last_reconnect_attempt');
  
  // Clear snap connection state
  localStorage.removeItem('SNAP_CONNECTED');
  localStorage.removeItem('SNAP_CONNECTION_TIME');
  
  // Clear localStorage items used by various modules
  localStorage.removeItem('doge_metamask_connected');
  localStorage.removeItem('doge_connection_state');
  localStorage.removeItem('doge_cached_address');
  
  // Just log that we're refreshing the state - we'll rely on localStorage clearing
  console.log('Refreshing snap service state...');
  
  console.log('✅ Application state has been completely reset');
}

// Expose utility functions to window for debugging purposes
if (typeof window !== 'undefined') {
  window.attemptReconnect = attemptReconnection;
  window.resetConnectionState = resetConnectionState;
}