/**
 * Mobile Wallet Connector
 * 
 * This module provides functionality to connect to MetaMask on mobile devices
 * by using deep linking to open the MetaMask mobile app.
 * 
 * For connection to MetaMask mobile, we use a combination of approaches:
 * 1. Deep linking to launch the MetaMask app directly with special snap parameters
 * 2. Smart detection for direct connection when user returns to our app
 * 3. Browser visibility events to detect when user returns to our app
 * 4. Local storage flags to maintain connection state across app switches
 * 5. Custom event dispatching to notify the UI of connection progress
 * 6. Direct browser redirect into MetaMask's built-in browser when needed
 */

// Import connection-checker functions
import { 
  markConnectionPending, 
  markConnectionFailed, 
  markConnectionSuccessful,
  hasPendingConnection,
  clearPendingConnection,
  getConnectionState
} from './connection-checker';

// Import shared connection utilities
import {
  setConnectionAttemptTimestamp,
  getConnectionAttemptTimestamp,
  clearConnectionAttemptState,
  wasRecentConnectionAttempt,
  notifyMobileConnectionSuccess as notifySuccess
} from '../utils/connection-utils';

// MetaMask deep links - multiple formats for different device types
const MM_UNIVERSAL_LINK = 'https://metamask.app.link/dapp/';
const MM_UNIVERSAL_LINK_ALT = 'https://metamask.io/dapp/';  // Alternative universal link format 
const MM_MOBILE_LINK = 'https://metamask.io/download/';
const MM_DEEP_LINK = 'metamask://';
const MM_DAPP_LINK = 'metamask-app://dapp/';  // Alternative URI scheme for some mobile devices
const MM_ETHEREUM_LINK = 'ethereum://'; // Ethereum protocol handler supported by some wallets
const MM_SNAP_LINK = 'https://metamask.app.link/snap/';
const MM_SNAP_LINK_ALT = 'https://metamask.io/snap/';
const MM_SNAP_DEEP_LINK = 'metamask://snap/';

// Local storage keys for connection state management
const STORAGE_KEYS = {
  CONNECTION_ATTEMPT: 'doge_mm_connection_attempt',
  RECONNECTING: 'doge_reconnecting_from_mobile',
  LAST_FAILURE: 'doge_mm_last_failure',
  MOBILE_CONNECTED: 'doge_mobile_connected',
  PENDING_CONNECTION: 'doge_pending_connection',
  CONNECTION_STATE: 'doge_connection_state',
  CACHED_ADDRESS: 'doge_cached_address',
  LAST_UI_UPDATE: 'doge_last_ui_update',
  DISCONNECTED_ADDRESS: 'doge_disconnected_address',
  DISCONNECTED_AT: 'doge_disconnected_at',
  CACHED_ADDRESS_USE: 'doge_using_cached_address'
};

// Extension to Window interface for custom properties
declare global {
  interface Window {
    updateWalletIndicator?: (state: 'connected' | 'cached' | 'disconnected' | 'connecting' | 'failed') => void;
    ethereum?: any;
  }
}

/**
 * Check if the user is on a mobile device
 * @returns true if the device is mobile
 */
export function isMobileDevice(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

/**
 * Check if the user has MetaMask browser extension installed
 * @returns true if MetaMask is available as a browser extension
 */
export function hasMetaMaskExtension(): boolean {
  return typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask === true;
}

/**
 * Check if the page is being loaded inside a mobile app WebView
 * @returns true if in WebView
 */
export function isInAppBrowser(): boolean {
  // Common strings found in WebView user agents
  const webViewStrings = ['FBAN', 'FBAV', 'Instagram', 'Twitter', 'Pinterest', 'GSA'];
  return webViewStrings.some(str => navigator.userAgent.includes(str));
}

/**
 * Creates a mobile deep link to open MetaMask
 * @param path Optional path to include in the deep link
 * @param params Optional parameters to include in the deep link
 * @param includeSnapParams Whether to include the snap connection parameters
 * @returns The formatted deep link URL
 */
export function createMetaMaskDeepLink(path?: string, params?: Record<string, string>, includeSnapParams: boolean = true): string {
  // Get the current hostname
  const host = window.location.hostname;
  const protocol = window.location.protocol;
  const port = (window.location.port ? `:${window.location.port}` : '');
  const url = `${protocol}//${host}${port}${path || ''}`;
  
  // Add query params if provided
  const urlWithParams = new URL(url);
  if (params) {
    Object.keys(params).forEach(key => {
      urlWithParams.searchParams.append(key, params[key]);
    });
  }
  
  // Add Snap-specific parameters if requested
  if (includeSnapParams) {
    urlWithParams.searchParams.append('metamask_snap', 'true');
    urlWithParams.searchParams.append('snap_action', 'connect');
    urlWithParams.searchParams.append('snap_id', 'npm:@doggyfi-official/kobosu');
  }
  
  // Format the final URL for deep linking in MetaMask
  return `${MM_UNIVERSAL_LINK}${encodeURIComponent(urlWithParams.toString())}`;
}

/**
 * Creates a direct MetaMask snap deep link
 * This uses the special MetaMask snap-specific format that directly requests snap connection
 * @param snapId The ID of the snap to connect
 * @param version Optional version of the snap to use (defaults to 'latest')
 * @returns The formatted snap-specific deep link
 */
export function createSnapDeepLink(snapId: string = 'npm:@doggyfi-official/kobosu', version: string = 'latest'): string {
  const params = `?snapId=${encodeURIComponent(snapId)}&version=${encodeURIComponent(version)}`;
  return `${MM_SNAP_LINK}${params}`;
}

/**
 * Opens MetaMask mobile app specifically for snap installation/connection
 * This method uses the dedicated snap protocol/links directly
 * 
 * @param snapId The ID of the snap to connect (defaults to DogeWallet snap ID)
 * @param version The version of the snap to use (defaults to 'latest')
 * @returns true if deep linking was attempted
 */
export function openMetaMaskMobileForSnap(snapId: string = 'npm:@doggyfi-official/kobosu', version: string = 'latest'): boolean {
  if (!isMobileDevice()) {
    console.log('Not a mobile device, skipping mobile snap connection');
    return false;
  }
  
  try {
    // Set flags for connection state tracking
    setConnectionAttemptTimestamp();
    markConnectionPending();
    
    const deepLink = createSnapDeepLink(snapId, version);
    console.log(`Opening MetaMask with snap-specific deep link: ${deepLink}`);
    window.location.href = deepLink;
    return true;
  } catch (e) {
    console.error('Error opening MetaMask for snap:', e);
    markConnectionFailed();
    return false;
  }
}

/**
 * Opens MetaMask mobile app on mobile devices
 * Uses a multi-method approach with concurrent techniques to maximize success chance
 * 
 * @param fallbackUrl URL to redirect to if deep linking fails
 * @returns true if deep linking was attempted
 */
export function openMetaMaskMobile(fallbackUrl?: string): boolean {
  if (!isMobileDevice()) {
    console.log('Not a mobile device, skipping mobile deep linking');
    return false;
  }
  
  // Already has extension, no need for mobile deep link
  if (hasMetaMaskExtension()) {
    console.log('Browser has MetaMask extension, skipping mobile deep linking');
    return false;
  }
  
  try {
    console.log('Attempting to open MetaMask mobile app');
    
    // Mark the connection attempt in local storage
    setConnectionAttemptTimestamp();
    markConnectionPending();
    
    // Get the current URL for the deep link
    const currentUrl = encodeURIComponent(window.location.href);
    
    // Create the primary deep link - using multiple formats for compatibility
    const primaryLink = `${MM_UNIVERSAL_LINK}${currentUrl}`;
    const alternateLink = `${MM_UNIVERSAL_LINK_ALT}${currentUrl}`;
    const directLink = `${MM_DEEP_LINK}`;
    
    // Notify the UI that we're opening MetaMask mobile
    notifyMobileOpening('Opening MetaMask mobile app');
    
    // Try the universal link first
    console.log(`Opening MetaMask with universal link: ${primaryLink}`);
    window.location.href = primaryLink;
    
    // Using fallback links isn't necessary anymore as we handle this better now
    
    return true;
  } catch (e) {
    console.error('Error opening MetaMask mobile:', e);
    markConnectionFailed();
    
    // If fallback URL provided, redirect there
    if (fallbackUrl) {
      window.location.href = fallbackUrl;
    }
    
    return false;
  }
}

/**
 * Get a display-friendly message for mobile wallet connection
 * @returns Instructions string based on device type
 */
export function getMobileWalletConnectionMessage(): string {
  if (isMobileDevice()) {
    if (hasMetaMaskExtension()) {
      return "Connect using the MetaMask extension";
    } else {
      return "Connect using MetaMask mobile app";
    }
  } else {
    return "Connect using MetaMask extension";
  }
}

/**
 * Checks if there's an active connection attempt
 * @returns true if there's a recent connection attempt
 */
export function hasActiveConnectionAttempt(): boolean {
  return wasRecentConnectionAttempt(60); // Check for attempts in the last 60 seconds
}

/**
 * Notify UI that we're opening MetaMask mobile
 * This dispatches an event that the UI can listen for to show appropriate messaging
 */
export function notifyMobileOpening(message?: string): void {
  console.log('💫 Opening MetaMask:', message);
  
  // Update UI to show connecting state
  if (window.updateWalletIndicator) {
    window.updateWalletIndicator('connecting');
  }
  
  // Set localStorage flag for reconnection detection
  localStorage.setItem('doge_opening_metamask', 'true');
  localStorage.setItem('doge_opening_timestamp', Date.now().toString());
  
  // Dispatch events for UI components to show opening state
  window.dispatchEvent(new CustomEvent('metamask_opening', {
    detail: { message }
  }));
}

/**
 * Notify UI that the mobile connection attempt failed
 * This dispatches an event that the UI can listen for to show error state
 */
export function notifyMobileConnectionFailed(message?: string, error?: string): void {
  const defaultMessage = 'Connection to MetaMask mobile app failed.';
  
  console.warn('❌ Mobile connection failed:', message || defaultMessage, error || '');
  
  // Update localStorage flags for connection state tracking
  localStorage.setItem('doge_connection_state', 'failed');
  localStorage.setItem('doge_last_failure', Date.now().toString());
  localStorage.removeItem('doge_pending_connection');
  
  // Dispatch events for UI components to update
  window.dispatchEvent(new CustomEvent('metamask_mobile_failed', {
    detail: {
      message: message || defaultMessage,
      error: error
    }
  }));
  
  window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
    detail: { connected: false, error: error }
  }));
  
  // Update UI to show failed state
  if (window.updateWalletIndicator) {
    window.updateWalletIndicator('failed');
  }
}

/**
 * Notify UI that the mobile connection was successful
 * This dispatches an event that the UI can listen for to update connection state
 * and also directly updates DOM elements for immediate visual feedback
 */
export function notifyMobileConnectionSuccess(message?: string, walletAddress?: string): void {
  const defaultMessage = 'Successfully connected to MetaMask mobile app.';
  
  console.log('✅ Mobile connection success detected');
  
  // Check if we've already recently updated the UI to avoid redundant updates
  // which can cause throttling and weird UI behavior
  const lastUpdateTime = parseInt(localStorage.getItem('doge_last_ui_update') || '0');
  const now = Date.now();
  
  // If we updated in the last 3 seconds, don't update again
  if (now - lastUpdateTime < 3000) {
    console.log('Skipping redundant UI update - already updated recently');
    
    // Just set connected flag and return
    localStorage.setItem('doge_metamask_connected', 'true');
    localStorage.setItem('doge_connection_state', 'connected');
    
    // Still dispatch a basic event for any listeners
    window.dispatchEvent(new CustomEvent('connection_state_updated', {
      detail: { connected: true }
    }));
    
    return;
  }
  
  try {
    // Record this update time
    localStorage.setItem('doge_last_ui_update', now.toString());
    localStorage.setItem('doge_metamask_connected', 'true');
    localStorage.setItem('doge_connection_state', 'connected');
    
    // Single global UI update through central function if available
    if (window.updateWalletIndicator) {
      console.log('Using global updateWalletIndicator for UI update');
      window.updateWalletIndicator('connected');
    }
    
    // Only perform DOM updates if absolutely necessary, and more selectively
    const disconnectedMsgs = document.querySelectorAll('[data-disconnected-wallet-message]');
    if (disconnectedMsgs.length > 0) {
      disconnectedMsgs.forEach(msg => {
        (msg as HTMLElement).style.display = 'none';
        msg.classList.add('hidden');
      });
    }

    // Make wallet section visible
    const walletSections = document.querySelectorAll('[data-connected-wallet-section]');
    if (walletSections.length > 0) {
      walletSections.forEach(section => {
        (section as HTMLElement).style.display = 'block';
        section.classList.remove('hidden');
      });
    }
    
    // Update only the main indicators rather than all of them
    // This avoids excessive UI thrashing
    const mainIndicator = document.querySelector('[data-wallet-indicator="main"]');
    if (mainIndicator) {
      mainIndicator.setAttribute('data-connection-state', 'connected');
      if (mainIndicator.classList.contains('wallet-indicator-dot')) {
        mainIndicator.classList.remove('bg-yellow-500');
        mainIndicator.classList.add('bg-green-500');
      }
    }
    
    // If we have an address, store it properly in localStorage for reconnection
    if (walletAddress) {
      localStorage.setItem('doge_cached_address', walletAddress);
      console.log(`Setting cached address in localStorage: ${walletAddress.substring(0, 8)}...`);
    }
    
    // Dispatch events for wider component reactivity
    window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
      detail: { message: message || defaultMessage }
    }));
    
    window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
      detail: { connected: true }
    }));
  } catch (error) {
    console.warn('Error updating UI elements on mobile connection success:', error);
  }
}

/**
 * SmartConnect - A streamlined mobile connection approach for MetaMask
 * 
 * This function provides a more direct and user-friendly approach to connecting
 * with MetaMask on mobile devices, by eliminating the need for manual browser
 * navigation in MetaMask.
 * 
 * @param snapId The ID of the snap to connect (defaults to DogeWallet snap ID)
 * @returns true if the connection process was initiated
 */

/**
 * Enhance document visibility change detection for reconnection when user returns from MetaMask mobile
 * Sets up event listeners to detect when the application regains focus after being in the background
 */
export function setupVisibilityChangeDetection(): void {
  console.log('📱 Setting up enhanced visibility change detection for mobile reconnection...');
  
  // Clean up any existing handlers first to avoid duplicates
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  window.removeEventListener('focus', handleWindowFocus);
  window.removeEventListener('pageshow', handlePageShow);
  
  // Set up the visibility change handler
  document.addEventListener('visibilitychange', handleVisibilityChange);
  
  // Also listen for window focus events which can occur when switching back to the browser
  window.addEventListener('focus', handleWindowFocus);
  
  // Listen for pageshow events which fire when the page is shown after being hidden
  window.addEventListener('pageshow', handlePageShow);
  
  console.log('✅ Enhanced visibility change detection setup complete');
}

/**
 * Handle document visibility change events
 * Triggers when the user switches tabs or apps, and returns to our app
 */
async function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    console.log('📱 Document visibility changed to visible - likely mobile app return detected');
    
    // Check if there was a recent connection attempt
    if (wasRecentConnectionAttempt(120)) { // 2 minute window for return
      console.log('🔄 Recent connection attempt detected - triggering reconnection flow');
      
      try {
        // Import reconnect-helper dynamically to avoid circular dependencies 
        const { attemptReconnection } = await import('@/utils/reconnect-helper');
        await attemptReconnection();
      } catch (error) {
        console.error('❌ Error during reconnection attempt:', error);
      }
    }
  }
}

/**
 * Handle window focus events
 * Similar to visibility change, but can catch some cases that visibility change misses
 */
async function handleWindowFocus() {
  console.log('📱 Window focus event detected - possible mobile app return');
  
  // Check if there was a recent connection attempt
  if (wasRecentConnectionAttempt(120)) {
    console.log('🔄 Recent connection attempt detected from focus event - triggering reconnection');
    
    try {
      // Import reconnect-helper dynamically to avoid circular dependencies
      const { attemptReconnection } = await import('@/utils/reconnect-helper');
      await attemptReconnection();
    } catch (error) {
      console.error('❌ Error during reconnection attempt from focus event:', error);
    }
  }
}

/**
 * Handle pageshow events
 * Fires when page is shown after being in a background tab or after a page is restored from bfcache
 */
async function handlePageShow(event: PageTransitionEvent) {
  // If the page is coming from the bfcache (persisted), we definitely need to reconnect
  if (event.persisted) {
    console.log('📱 Page restored from back/forward cache - definite return from other app');
    
    try {
      // Import reconnect-helper dynamically to avoid circular dependencies
      const { attemptReconnection } = await import('@/utils/reconnect-helper');
      await attemptReconnection();
    } catch (error) {
      console.error('❌ Error during reconnection attempt from pageshow event:', error);
    }
  }
}

export function smartMetaMaskConnect(snapId: string = 'npm:@doggyfi-official/kobosu'): boolean {
  // Only proceed if this is a mobile device
  if (!isMobileDevice()) {
    console.log('Not a mobile device, skipping mobile connection flow');
    return false;
  }
  
  // If using a mobile browser that has MetaMask extension, don't use mobile flow
  if (hasMetaMaskExtension()) {
    console.log('MetaMask extension detected in browser, using standard extension flow');
    return false;
  }
  
  console.log('Initiating simplified MetaMask connection flow for mobile');
  
  // Mark connection as pending for verification after return
  setConnectionAttemptTimestamp();
  
  // Notify the UI that we're opening MetaMask
  notifyMobileOpening('Opening MetaMask. Will connect automatically when you return.');
  
  // Mark the connection explicitly as pending for state tracking
  markConnectionPending();
  
  // Ensure the visibility change detection is set up
  setupVisibilityChangeDetection();
  
  // Get the current page URL to include in the deep link
  // This makes the app open our site directly in MetaMask's browser
  const currentUrl = encodeURIComponent(window.location.href);
  
  // Create a universal link that opens MetaMask AND loads our dapp
  // This is the key improvement - it passes our URL so it appears directly in MetaMask
  const universalLink = `${MM_UNIVERSAL_LINK}${currentUrl}`;
  
  try {
    // Open MetaMask with our dapp loaded
    window.location.href = universalLink;
    return true;
  } catch (e) {
    console.error('Error opening MetaMask with SmartConnect:', e);
    
    // Fallback to regular method
    try {
      // Try standard universal link as fallback
      window.location.href = MM_UNIVERSAL_LINK;
      return true;
    } catch (fallbackError) {
      console.error('Fallback MetaMask link also failed:', fallbackError);
      markConnectionFailed();
      return false;
    }
  }
}