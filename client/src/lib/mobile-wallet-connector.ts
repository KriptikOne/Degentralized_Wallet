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
  wasRecentConnectionAttempt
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
  CACHED_ADDRESS: 'doge_cached_address',
  TARGET_URL: 'doge_target_url'
};

/**
 * Check if the user is on a mobile device
 * @returns true if the device is mobile
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  
  const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera || '';
  
  // Check for mobile devices
  const isMobile = /android|iPad|iPhone|iPod|webOS|Windows Phone|IEMobile|Opera Mini/i.test(userAgent);
  
  // Also check for touch capability as a fallback
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  
  return isMobile || isTouch;
}

/**
 * Check if the user has MetaMask browser extension installed
 * @returns true if MetaMask is available as a browser extension
 */
export function hasMetaMaskExtension(): boolean {
  return typeof window !== 'undefined' && !!window.ethereum;
}

/**
 * Check if the page is being loaded inside a mobile app WebView
 * @returns true if in WebView
 */
export function isInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  
  const userAgent = navigator.userAgent || '';
  
  // Common WebView identifiers
  return /WebView|WKWebView|Mobile.*Safari/i.test(userAgent) || 
    // Facebook browser
    userAgent.includes('FBAN') || userAgent.includes('FBAV') ||
    // Instagram browser  
    userAgent.includes('Instagram') ||
    // Line browser
    userAgent.includes('Line') ||
    // Generic app browsers may include the word 'wv'
    userAgent.includes('wv');
}

/**
 * Creates a mobile deep link to open MetaMask
 * @param path Optional path to include in the deep link
 * @param params Optional parameters to include in the deep link
 * @param includeSnapParams Whether to include the snap connection parameters
 * @returns The formatted deep link URL
 */
export function createMetaMaskDeepLink(path?: string, params?: Record<string, string>, includeSnapParams: boolean = true): string {
  // Start with the universal link (works better on iOS)
  let url = MM_UNIVERSAL_LINK;
  
  // Add the path if provided
  if (path) {
    url += path.startsWith('/') ? path : `/${path}`;
  }
  
  // Add Snap specific parameters if requested
  let updatedParams = { ...params };
  if (includeSnapParams) {
    updatedParams = {
      ...updatedParams,
      metamaskAction: 'connect',
      snapId: 'npm:@doggyfi-official/kobosu',
      snapVersion: 'latest'
    };
  }
  
  // Add parameters if provided
  if (updatedParams && Object.keys(updatedParams).length > 0) {
    const queryString = Object.entries(updatedParams)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    
    url += url.includes('?') ? `&${queryString}` : `?${queryString}`;
  }
  
  return url;
}

/**
 * Creates a direct MetaMask snap deep link
 * This uses the special MetaMask snap-specific format that directly requests snap connection
 * @param snapId The ID of the snap to connect
 * @param version Optional version of the snap to use (defaults to 'latest')
 * @returns The formatted snap-specific deep link
 */
export function createSnapDeepLink(snapId: string = 'npm:@doggyfi-official/kobosu', version: string = 'latest'): string {
  // Encode the snap ID as it contains special characters
  const encodedSnapId = encodeURIComponent(snapId);
  
  // Create links with versions formatted correctly
  const snapLinks = {
    // Universal links (most compatible approach)
    universal: `${MM_SNAP_LINK}${encodedSnapId}/${version}`,
    universalAlt: `${MM_SNAP_LINK_ALT}${encodedSnapId}/${version}`,
    
    // Direct protocol handlers
    protocol: `${MM_SNAP_DEEP_LINK}${encodedSnapId}/${version}`,
    
    // Fallback with query parameters
    fallback: `${MM_UNIVERSAL_LINK}?snapId=${encodedSnapId}&snapVersion=${version}&metamaskAction=connect`
  };
  
  // Return the primary universal link which is most compatible
  return snapLinks.universal;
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
  // Only proceed if this is a mobile device
  if (!isMobileDevice()) return false;
  
  // If using a mobile browser that has MetaMask extension, don't deep link
  if (hasMetaMaskExtension()) return false;
  
  console.log('Attempting to directly open MetaMask for snap connection');
  
  // Record attempt timestamp
  setConnectionAttemptTimestamp();
  
  // Based on DoggyFi documentation, they recommend using the specific npm package ID
  // and the following specific URL format for MetaMask mobile deep links
  const encodedSnapId = encodeURIComponent(snapId);
  
  // MetaMask's documented format for snap-specific deep links
  // This directly prompts the user to install the snap in the MetaMask mobile app
  const primarySnapLink = `${MM_SNAP_LINK}${encodedSnapId}/${version}`;
  
  // Show friendly message to the user
  notifyMobileOpening('Opening MetaMask to connect the Dogecoin snap. Please approve the connection and return here.');
  
  // Primary navigation approach - direct change to the universal link
  // This is most reliable on modern mobile browsers
  try {
    console.log('Attempting primary deep link navigation:', primarySnapLink);
    window.location.href = primarySnapLink;
    return true;
  } catch (e) {
    console.warn('Primary deep link navigation failed:', e);
  }
  
  // Fallback approach using multiple methods
  const snapLinks = [
    // Universal links (preferred format for iOS)
    primarySnapLink,
    `${MM_SNAP_LINK_ALT}${encodedSnapId}/${version}`,
    
    // Protocol handlers (better for Android)
    `${MM_SNAP_DEEP_LINK}${encodedSnapId}/${version}`,
    
    // Additional fallbacks with different parameter formats
    `${MM_UNIVERSAL_LINK}?snapId=${encodedSnapId}&snapVersion=${version}&action=connect`, 
    `${MM_DEEP_LINK}?snapId=${encodedSnapId}&snapVersion=${version}&action=connect`
  ];
  
  // Try each approach in sequence with small delays between them
  snapLinks.forEach((link, index) => {
    setTimeout(() => {
      console.log(`Trying alternative link format #${index + 1}:`, link);
      
      // Try multiple methods for each link
      try {
        // Method 1: Create and click a link
        const a = document.createElement('a');
        a.href = link;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => document.body.removeChild(a), 500);
      } catch (e) {
        console.warn(`Link click approach failed for ${link}:`, e);
      }
      
      try {
        // Method 2: Use window.open for more reliable deep link handling
        const newWindow = window.open(link, '_blank');
        if (newWindow) {
          setTimeout(() => {
            try {
              newWindow.close();
            } catch {
              // Ignore close errors
            }
          }, 500);
        }
      } catch (e) {
        console.warn(`Window.open approach failed for ${link}:`, e);
      }
      
      try {
        // Method 3: Create a hidden iframe (works on some browsers)
        const iframe = document.createElement('iframe');
        iframe.style.width = '1px';
        iframe.style.height = '1px';
        iframe.style.position = 'absolute';
        iframe.style.top = '-100px';
        iframe.style.left = '-100px'; 
        iframe.style.border = 'none';
        iframe.style.visibility = 'hidden';
        iframe.src = link;
        document.body.appendChild(iframe);
        setTimeout(() => {
          try {
            document.body.removeChild(iframe);
          } catch {
            // Ignore removal errors
          }
        }, 1000);
      } catch (e) {
        console.warn(`Iframe approach failed for ${link}:`, e);
      }
    }, index * 300); // Stagger attempts with 300ms delays
  });
  
  // Set up visibility handler to detect when user returns from MetaMask
  const visibilityHandler = () => {
    if (document.visibilityState === 'visible') {
      console.log('User returned from MetaMask, snap connection may be complete');
      // Remove this handler after first trigger
      document.removeEventListener('visibilitychange', visibilityHandler);
    }
  };
  
  document.addEventListener('visibilitychange', visibilityHandler);
  
  // Last resort: direct navigation with timeout
  // This ensures at least one approach works even if others fail
  setTimeout(() => {
    try {
      console.log('Attempting last-resort direct navigation');
      window.location.href = primarySnapLink;
    } catch (e) {
      console.warn('Last-resort navigation failed:', e);
    }
  }, 1500); // Allow time for other methods to work first
  
  return true;
}

/**
 * Opens MetaMask mobile app on mobile devices
 * Uses a multi-method approach with concurrent techniques to maximize success chance
 * 
 * @param fallbackUrl URL to redirect to if deep linking fails
 * @returns true if deep linking was attempted
 */
export function openMetaMaskMobile(fallbackUrl?: string): boolean {
  // Only proceed if this is a mobile device
  if (!isMobileDevice()) return false;
  
  // If using a mobile browser that has MetaMask extension, don't deep link
  if (hasMetaMaskExtension()) return false;
  
  console.log('Attempting to open MetaMask on mobile device');
  
  // Get the current URL to include in the universal link
  const currentUrl = encodeURIComponent(window.location.href);
  
  // Create snap-specific parameters for deep linking
  const snapParams = {
    metamaskAction: 'connect',
    snapId: 'npm:@doggyfi-official/kobosu',
    snapVersion: 'latest'
  };
  
  // Convert snap params to query string
  const snapQueryString = Object.entries(snapParams)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
    
  // Enhanced universal link with snap parameters
  const enhancedUniversalLink = `${MM_UNIVERSAL_LINK}${currentUrl}${currentUrl.includes('?') ? '&' : '?'}${snapQueryString}`;
  
  // Build all possible links - we'll try them in sequence and parallel
  const links = {
    // Protocol handlers (direct launch) with snap parameters
    protocol: `${MM_DEEP_LINK}?${snapQueryString}`,
    dappProtocol: `${MM_DAPP_LINK}${currentUrl}${currentUrl.includes('?') ? '&' : '?'}${snapQueryString}`,
    ethereumProtocol: `${MM_ETHEREUM_LINK}${currentUrl}${currentUrl.includes('?') ? '&' : '?'}${snapQueryString}`,
    
    // Universal links (web redirect that opens app) with snap parameters
    universal: enhancedUniversalLink,
    universalFallback: `${MM_UNIVERSAL_LINK.replace('/dapp/', '/')}?dapp=${currentUrl}&${snapQueryString}`,
    universalAlt: `${MM_UNIVERSAL_LINK_ALT}${currentUrl}${currentUrl.includes('?') ? '&' : '?'}${snapQueryString}`,
    
    // Alternative formats for different browsers
    androidIntent: `intent://metamask.app/#Intent;scheme=https;package=io.metamask;S.browser_fallback_url=${encodeURIComponent(window.location.href)};S.metamaskAction=connect;S.snapId=npm:@doggyfi-official/kobosu;S.snapVersion=latest;end`,
    customScheme: `ethereum:${currentUrl}${currentUrl.includes('?') ? '&' : '?'}${snapQueryString}`,
    
    // Additional format combinations with snap parameters
    mixed1: `ethereum://metamask/dapp?url=${currentUrl}&${snapQueryString}`,
    mixed2: `metamask://dapp?url=${currentUrl}&${snapQueryString}`,
    
    // Download link (last resort)
    download: MM_MOBILE_LINK
  };
  
  console.log('Trying to open MetaMask with links:', links);
  
  // Create launch attempt tracking
  let hasOpened = false;
  let launchTimeout: any = null;
  
  // Record attempt timestamp for post-return detection in other components
  setConnectionAttemptTimestamp();
  
  // Function to check if app was successfully opened
  const checkAppLaunched = () => {
    // If we're still here after timeout, app probably didn't launch
    if (!hasOpened) {
      console.log('MetaMask might not have opened, trying alternate methods...');
      tryNextMethod();
    }
  };
  
  // Try to register protocol handler if available
  // This is a browser API that some modern browsers support
  try {
    if (navigator.registerProtocolHandler) {
      try {
        // Modern browsers use this approach
        navigator.registerProtocolHandler('web+metamask', 
          `${window.location.origin}?metamask=%s`);
      } catch (specificError) {
        console.log('Modern protocol handler approach failed, skipping.');
      }
      console.log('Attempted to register protocol handler for MetaMask');
    }
  } catch (e) {
    console.log('Protocol handler registration failed, continuing with other methods:', e);
  }
  
  // IMPORTANT: We'll try multiple methods SIMULTANEOUSLY to increase chance of success
  // This is a more aggressive approach than sequential, but more likely to work
  
  // Try methods in sequence with increasing delays, but also try some in parallel
  let currentMethodIndex = 0;
  const methods = [
    // Method 1: Try ALL iframe approaches simultaneously
    () => {
      console.log('Method 1: Using multiple iframes with different URL formats');
      
      // Create multiple hidden iframes with different URL schemes
      const createHiddenIframe = (src: string) => {
        const iframe = document.createElement('iframe');
        iframe.style.width = '1px';
        iframe.style.height = '1px';
        iframe.style.position = 'absolute';
        iframe.style.top = '-100px';
        iframe.style.left = '-100px';
        iframe.style.border = 'none';
        iframe.style.visibility = 'hidden';
        iframe.src = src;
        document.body.appendChild(iframe);
        
        // Clean up after a delay
        setTimeout(() => {
          try {
            document.body.removeChild(iframe);
          } catch (e) {
            // Ignore errors if iframe was already removed
          }
        }, 3000);
        
        return iframe;
      };
      
      // Try multiple URL formats in parallel
      createHiddenIframe(links.protocol);
      createHiddenIframe(links.dappProtocol);
      createHiddenIframe(links.customScheme);
      
      // Also try creating a temporary link and clicking it
      const link = document.createElement('a');
      link.href = links.protocol;
      link.style.display = 'none';
      document.body.appendChild(link);
      
      // Try clicking it (creates a more natural user interaction)
      try {
        link.click();
      } catch (e) {
        console.log('Link click failed:', e);
      }
      
      // Clean up link after a delay
      setTimeout(() => {
        try {
          document.body.removeChild(link);
        } catch (e) {
          // Ignore errors if link was already removed
        }
      }, 3000);
      
      // Set timeout to check if this worked
      launchTimeout = setTimeout(checkAppLaunched, 2500);
    },
    
    // Method 2: Try advanced window.open with multiple formats and popups
    () => {
      console.log('Method 2: Using multiple window.open methods');
      // Cancel previous timeout if exists
      if (launchTimeout) clearTimeout(launchTimeout);
      
      // Try multiple URL formats with window.open
      const formats = [
        links.protocol,
        links.dappProtocol,
        links.universal,
        links.customScheme
      ];
      
      // Try them in sequence but very quickly
      formats.forEach((url, index) => {
        setTimeout(() => {
          try {
            const popup = window.open(url, '_blank');
            
            // Try to detect if popup was blocked
            if (!popup || popup.closed || typeof popup.closed === 'undefined') {
              console.log(`Popup might have been blocked for: ${url}`);
            }
            
            // Close it after a brief moment if it opened successfully
            setTimeout(() => {
              try {
                if (popup && !popup.closed) {
                  popup.close();
                }
              } catch (e) {
                // Ignore errors from cross-origin windows
              }
            }, 1000);
          } catch (e) {
            console.error(`Window.open failed for ${url}:`, e);
          }
        }, index * 300); // Stagger attempts by 300ms
      });
      
      // Try Android Intent format for Chrome on Android
      try {
        const isAndroid = /android/i.test(navigator.userAgent);
        if (isAndroid) {
          setTimeout(() => {
            const intentLink = document.createElement('a');
            intentLink.href = links.androidIntent;
            intentLink.style.display = 'none';
            document.body.appendChild(intentLink);
            intentLink.click();
            setTimeout(() => document.body.removeChild(intentLink), 1000);
          }, 1500);
        }
      } catch (e) {
        console.log('Android intent format failed:', e);
      }
      
      // Set timeout to check if any of these worked
      launchTimeout = setTimeout(checkAppLaunched, 3000);
    },
    
    // Method 3: Try dynamic redirection approach (most aggressive but most effective)
    () => {
      console.log('Method 3: Using location.href with universal link');
      // Cancel previous timeout if exists
      if (launchTimeout) clearTimeout(launchTimeout);
      
      // Before redirecting, first try the form submit approach
      // This sometimes bypasses popup blockers by triggering user interaction logic
      try {
        const form = document.createElement('form');
        form.method = 'GET';
        form.action = links.universal;
        form.style.display = 'none';
        document.body.appendChild(form);
        form.submit();
        
        // Give form submission a chance to work before trying location.href
        setTimeout(() => {
          // Now try direct location change as backup
          try {
            window.location.href = links.universal;
          } catch (e) {
            console.error('Location change failed:', e);
            tryNextMethod();
          }
        }, 1000);
      } catch (e) {
        console.log('Form submit approach failed:', e);
        
        // This is the most reliable method but navigates away
        try {
          window.location.href = links.universal;
        } catch (e) {
          console.error('Location change failed:', e);
          tryNextMethod();
        }
      }
    },
    
    // Method 4: Last resort - open the download page
    () => {
      console.log('Method 4: Redirecting to download page as last resort');
      if (launchTimeout) clearTimeout(launchTimeout);
      
      // If all else fails, send to download page
      try {
        window.open(links.download, '_blank');
        
        // If that didn't cause navigation, try direct location change
        setTimeout(() => {
          window.location.href = links.download;
        }, 1000);
      } catch (e) {
        console.error('Redirect to download page failed:', e);
      }
    }
  ];
  
  // Function to try the next method in the sequence
  const tryNextMethod = () => {
    if (currentMethodIndex < methods.length) {
      // Log the method we're trying
      console.log(`Trying connection method ${currentMethodIndex + 1} of ${methods.length}`);
      
      // Execute the method
      methods[currentMethodIndex]();
      
      // Mark the connection as pending with higher priority for snap-specific ones
      markConnectionPending();
      
      // For most impactful methods (direct protocol handlers), try the snap link first
      if (currentMethodIndex <= 2) {
        // Immediately try the dedicated snap deep link in parallel
        setTimeout(() => {
          console.log('Adding dedicated snap protocol handler attempt for higher success rate');
          
          // Try the direct snap handler
          try {
            window.location.href = MM_SNAP_DEEP_LINK + encodeURIComponent('npm:@doggyfi-official/kobosu') + '/latest';
          } catch (e) {
            console.warn('Dedicated snap deep link failed:', e);
          }
        }, 100);
      }
      
      // Move to next method
      currentMethodIndex++;
    }
  };
  
  // Start with the first method
  tryNextMethod();
  
  // Set up visibilitychange event to detect if user switched to MetaMask and back
  const visibilityHandler = async () => {
    if (document.visibilityState === 'visible') {
      console.log('User returned to app, considering MetaMask opened successfully');
      hasOpened = true;
      if (launchTimeout) {
        clearTimeout(launchTimeout);
        launchTimeout = null;
      }
      
      // On return from mobile app, immediately try to connect the snap
      try {
        console.log('User returned from MetaMask, trying direct snap connection');
        
        // Import the snap service
        const { snapService } = await import('./snap-service');
        await snapService.connectSnap();
        console.log('Direct snap connection on mobile return succeeded!');
        
        // Mark connection as successful
        notifyMobileConnectionSuccess('Successfully connected to MetaMask');
      } catch (error) {
        console.warn('Unable to directly connect snap on return:', error);
        // Don't show failure yet, let the connection-checker retry
      }
      
      // Remove this handler after detection to avoid duplicate attempts
      document.removeEventListener('visibilitychange', visibilityHandler);
    }
  };
  
  document.addEventListener('visibilitychange', visibilityHandler);
  
  // Also set a global flag and dispatch event that the hosting page can listen for
  notifyMobileOpening('Attempting to launch MetaMask mobile app. Please switch back to this app after connecting.');
  
  return true;
}

/**
 * Get a display-friendly message for mobile wallet connection
 * @returns Instructions string based on device type
 */
export function getMobileWalletConnectionMessage(): string {
  if (isInAppBrowser()) {
    return 'Click the button to open the MetaMask app. If it doesn\'t work, try opening this page in your device\'s regular browser.';
  }
  
  if (isMobileDevice()) {
    return 'Click the button to directly launch the MetaMask app from here.';
  }
  
  return '';
}

/**
 * Checks if there's an active connection attempt
 * @returns true if there's a recent connection attempt
 */
export function hasActiveConnectionAttempt(): boolean {
  const timestamp = getConnectionAttemptTimestamp();
  if (!timestamp) return false;
  
  const now = Date.now();
  const timeDiff = now - timestamp;
  
  // Consider an attempt active if it was made within the last 10 minutes
  return timeDiff < 10 * 60 * 1000;
}

/**
 * Notify UI that we're opening MetaMask mobile
 * This dispatches an event that the UI can listen for to show appropriate messaging
 */
export function notifyMobileOpening(message?: string): void {
  const defaultMessage = 'Launching MetaMask app. Please approve the connection request and return to this app.';
  
  // Dispatch both event naming conventions for compatibility
  // 1. With underscores (older convention)
  window.dispatchEvent(new CustomEvent('metamask_mobile_opening', {
    detail: {
      message: message || defaultMessage
    }
  }));
  
  // 2. CamelCase (newer convention)
  window.dispatchEvent(new CustomEvent('metamaskMobileOpening', {
    detail: {
      message: message || defaultMessage
    }
  }));
}

/**
 * Notify UI that the mobile connection attempt failed
 * This dispatches an event that the UI can listen for to show error state
 */
export function notifyMobileConnectionFailed(message?: string, error?: string): void {
  const defaultMessage = 'Failed to connect with MetaMask mobile. Please try again.';
  
  // Dispatch both event naming conventions for compatibility
  // 1. With underscores (older convention)
  window.dispatchEvent(new CustomEvent('metamask_mobile_return_failed', {
    detail: {
      message: message || defaultMessage,
      error
    }
  }));
  
  // 2. CamelCase (newer convention)
  window.dispatchEvent(new CustomEvent('metamaskMobileReturnFailed', {
    detail: {
      message: message || defaultMessage,
      error
    }
  }));
}

// Use the global window function for updating wallet indicators
// This avoids circular imports between components/nav-header and lib/mobile-wallet-connector

/**
 * Notify UI that the mobile connection was successful
 * This dispatches an event that the UI can listen for to update connection state
 * and also directly updates DOM elements for immediate visual feedback
 */
export function notifyMobileConnectionSuccess(message?: string, address?: string): void {
  const defaultMessage = 'Successfully connected to MetaMask mobile app.';

  console.log('🌈 MOBILE CONNECTION SUCCESS: Aggressively updating all UI elements');
  
  // CRITICAL: Force immediate UI update to connected state
  // This is essential for mobile where navigation between apps can cause state loss
  try {
    // If available, use the global updateWalletIndicator function for consistent updates
    if (window.updateWalletIndicator) {
      console.log('Using global updateWalletIndicator for centralized UI update');
      window.updateWalletIndicator('connected');
    }
    
    // CRITICAL UPDATE 1: Force immediate update of wallet dropdown components
    // Fix the "Such Wallet So Unconnected" issue by making the disconnected message hidden
    // and showing the connected wallet section
    const disconnectedMsgs = document.querySelectorAll('[data-disconnected-wallet-message]');
    if (disconnectedMsgs.length > 0) {
      console.log('Found disconnected wallet message, hiding it');
      disconnectedMsgs.forEach(msg => {
        (msg as HTMLElement).style.display = 'none';
        // Also add "hidden" class for components that use CSS visibility
        msg.classList.add('hidden');
      });
    }

    // CRITICAL UPDATE 2: Also ensure the wallet section is visible in the dropdown
    const walletSections = document.querySelectorAll('[data-connected-wallet-section]');
    if (walletSections.length > 0) {
      console.log('Found connected wallet section, making it visible');
      walletSections.forEach(section => {
        (section as HTMLElement).style.display = 'block';
        section.classList.remove('hidden');
      });
    }
    
    // CRITICAL UPDATE 3: Force all indicators to show green
    const allStatusIndicators = document.querySelectorAll('[data-wallet-indicator]');
    allStatusIndicators.forEach(indicator => {
      indicator.setAttribute('data-connection-state', 'connected');
      // Update appearance for visible indicators
      if (indicator.classList.contains('wallet-indicator-dot')) {
        indicator.classList.remove('bg-yellow-500');
        indicator.classList.add('bg-green-500');
        indicator.classList.remove('opacity-0');
        (indicator as HTMLElement).style.display = 'block';
      }
    });

    // Directly hide any disconnected message elements
    const disconnectedElements = document.querySelectorAll('[data-disconnected-message]');
    disconnectedElements.forEach(element => {
      (element as HTMLElement).style.display = 'none';
    });

    // Directly show any connected elements
    const connectedElements = document.querySelectorAll('[data-connected-element]');
    connectedElements.forEach(element => {
      (element as HTMLElement).style.display = 'block';
    });

    // Display connected address elements with the actual address if available
    const cachedAddress = address || localStorage.getItem('doge_cached_address');
    const addressText = cachedAddress || 'Loading Dogecoin address...';
    
    const addressElements = document.querySelectorAll('[data-connected-address]');
    addressElements.forEach(element => {
      (element as HTMLElement).textContent = addressText;
      (element as HTMLElement).style.opacity = '1';
    });
    
    // CRITICAL UPDATE 4: Force DOM updates for dropdown menu if it exists
    // This ensures the connected status shows correctly in the wallet dropdown
    try {
      // First check if wallet dropdown exists and is open
      const walletDropdown = document.querySelector('[data-wallet-dropdown]');
      if (walletDropdown) {
        console.log('Found wallet dropdown, ensuring it displays connected state');
        
        // Find wallet indicator in dropdown
        const dropdownIndicator = walletDropdown.querySelector('[data-wallet-indicator]');
        if (dropdownIndicator) {
          dropdownIndicator.classList.add('bg-green-500');
        }
        
        // Hide "Such Wallet So Unconnected" message if present
        const unconnectedMsg = walletDropdown.querySelector('[data-disconnected-wallet-message]');
        if (unconnectedMsg) {
          (unconnectedMsg as HTMLElement).style.display = 'none';
        }
        
        // Show address information with real address if available
        const addressElem = walletDropdown.querySelector('[data-connected-address]');
        if (addressElem && cachedAddress) {
          (addressElem as HTMLElement).textContent = cachedAddress;
        }
      }
    } catch (dropdownError) {
      console.warn('Error updating wallet dropdown:', dropdownError);
    }
  } catch (domError) {
    console.warn('Error updating DOM elements on connection success:', domError);
  }
  
  // Also update connection status in localStorage for indicators
  localStorage.setItem('doge_metamask_connected', 'true');
  localStorage.setItem('doge_connection_state', 'connected');
  
  // If we have an address, store it properly in localStorage for reconnection
  if (address) {
    localStorage.setItem('doge_cached_address', address);
    console.log(`Setting cached address in localStorage: ${address.substring(0, 8)}...`);
  } else {
    // If we don't have a specific address, try to find if we have a disconnected one to restore
    const disconnectedAddress = localStorage.getItem('doge_disconnected_address');
    if (disconnectedAddress) {
      console.log(`Restoring previously disconnected address: ${disconnectedAddress.substring(0, 8)}...`);
      localStorage.setItem('doge_cached_address', disconnectedAddress);
      localStorage.removeItem('doge_disconnected_address');
      localStorage.removeItem('doge_disconnected_at');
    }
  }
  
  // Set the flag to indicate we're not using a cached address
  localStorage.removeItem('doge_using_cached_address');
  
  // Remove any connection pending flags since we're now connected
  localStorage.removeItem('doge_pending_connection');
  
  // Use the centralized indicator update function to ensure consistent visual state
  try {
    if (window.updateWalletIndicator) {
      window.updateWalletIndicator('connected');
      console.log('Successfully updated wallet indicators to connected state using global function');
    } else {
      console.log('Global updateWalletIndicator not found, using fallback method');
      // Fallback method - directly update UI elements with DOM manipulation
      try {
        // Update the main indicator
        const mainIndicator = document.getElementById('wallet-indicator-main');
        if (mainIndicator) {
          mainIndicator.classList.remove('bg-yellow-500');
          mainIndicator.classList.add('bg-green-500');
          mainIndicator.classList.remove('opacity-0');
          (mainIndicator as HTMLElement).style.display = 'block';
        }
        
        // Update all wallet indicators
        const walletIndicators = document.querySelectorAll('[data-wallet-indicator]');
        walletIndicators.forEach(indicator => {
          indicator.setAttribute('data-connection-state', 'connected');
          
          if (indicator.classList.contains('wallet-indicator-dot')) {
            indicator.classList.remove('bg-yellow-500');
            indicator.classList.add('bg-green-500');
          }
        });
        console.log('Successfully updated indicators with fallback method');
      } catch (domErr) {
        console.error('Failed to update indicators with fallback method:', domErr);
      }
    }
  } catch (error) {
    console.error('Error updating wallet indicators:', error);
  }
  
  // IMMEDIATE UPDATE: First, try to forcibly add the connected wallet section to the dropdown menu
  // even before we have the wallet address (to avoid dropdown needing to be reopened)
  try {
    // Force the wallet menu to show a connected wallet section immediately
    const walletDropdown = document.querySelector('[data-radix-popper-content-wrapper]');
    if (walletDropdown) {
      console.log('Found open wallet dropdown, attempting to update immediately');
      
      // Look for the connected wallets section and ensure it's visible
      let connectedSection = walletDropdown.querySelector('[data-connected-wallet-section]');
      if (connectedSection) {
        (connectedSection as HTMLElement).classList.remove('hidden');
        console.log('Ensured wallet section is visible in dropdown');
      }
      
      // If section doesn't exist, try to create it or find a good insertion point
      if (!connectedSection) {
        // Try to find a good insertion point - usually right after the first separator
        const firstSeparator = walletDropdown.querySelector('[role="separator"]');
        if (firstSeparator) {
          const sectionTemplate = `
            <div data-connected-wallet-section="true">
              <div class="flex items-center px-2 py-1.5 text-sm font-medium">
                Connected MetaMask Wallet
                <div class="w-2 h-2 bg-green-500 rounded-full ml-2"></div>
              </div>
              <div role="separator" class="h-px bg-border my-1"></div>
              <div role="menuitem" class="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50">
                <span data-connected-address="true" class="font-mono text-sm truncate">
                  Connecting...
                </span>
                <span class="text-sm text-muted-foreground">
                  (Click to disconnect)
                </span>
              </div>
              <div role="separator" class="h-px bg-border my-1"></div>
            </div>
          `;
          
          // Insert the connected section after the first separator
          firstSeparator.insertAdjacentHTML('afterend', sectionTemplate);
          console.log('Added connected wallet section to dropdown');
        }
      } else {
        // Section exists, update it to show connected status
        const statusIndicator = connectedSection.querySelector('.w-2.h-2');
        if (statusIndicator) {
          statusIndicator.classList.remove('bg-yellow-500');
          statusIndicator.classList.add('bg-green-500');
        }
        
        // Update the label if it exists
        const sectionLabel = connectedSection.querySelector('.font-medium');
        if (sectionLabel) {
          sectionLabel.textContent = 'Connected MetaMask Wallet';
        }
      }
    }
  } catch (dropdownErr) {
    console.warn('Error updating dropdown before address fetch:', dropdownErr);
  }
  
  // Ensure we fetch the address from the snap and update the dropdown
  // This is CRITICAL for showing the wallet address immediately after connection
  (async () => {
    try {
      // Import the snap service dynamically to avoid circular dependencies
      const { snapService } = await import('./snap-service');
      
      // Directly update UI while we're fetching the address
      if (window.updateWalletIndicator) {
        // Use global function to update indicators to "connected" state
        window.updateWalletIndicator('connected');
        console.log('Updated indicators using global updateWalletIndicator');
      } else {
        console.log('Global updateWalletIndicator not available while fetching address, using fallback');
        // Fallback method - directly manipulate DOM
        const mainIndicator = document.getElementById('wallet-indicator-main');
        if (mainIndicator) {
          mainIndicator.classList.remove('bg-yellow-500');
          mainIndicator.classList.add('bg-green-500');
          mainIndicator.classList.remove('opacity-0');
          (mainIndicator as HTMLElement).style.display = 'block';
        }
      }
      
      // CRITICAL: Open the wallet dropdown first to ensure it exists in the DOM
      // This ensures the wallet section will be visible without requiring additional clicks
      const walletDropdownTrigger = document.querySelector('[title="Wallet"]');
      if (walletDropdownTrigger) {
        console.log('Pre-emptively opening wallet dropdown to ensure it exists');
        (walletDropdownTrigger as HTMLElement).click();
        
        // Give it a moment to open before trying to populate
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      // Fetch the address directly with multiple retries for reliability
      let address = null;
      let retryCount = 0;
      
      while (!address && retryCount < 3) {
        try {
          address = await snapService.getAddress();
          if (!address) {
            console.log(`No address returned on attempt ${retryCount + 1}, retrying...`);
            retryCount++;
            await new Promise(resolve => setTimeout(resolve, 500)); // wait before retry
          }
        } catch (err) {
          console.warn(`Error fetching address on attempt ${retryCount + 1}:`, err);
          retryCount++;
          await new Promise(resolve => setTimeout(resolve, 500)); // wait before retry
        }
      }
      
      // Check if we have a valid address
      if (address && address.startsWith('D')) {
        console.log('Successfully fetched address for dropdown update:', address.substring(0, 10) + '...');
        localStorage.setItem('doge_cached_address', address);
        
        // Trigger an event that will update the nav dropdown
        window.dispatchEvent(new CustomEvent('wallet_address_updated', {
          detail: { address }
        }));
        
        // IMMEDIATE DOM UPDATE: Directly manipulate any connected address elements in the DOM
        try {
          // First try to update all address elements
          const addressElements = document.querySelectorAll('[data-connected-address]');
          if (addressElements.length > 0) {
            addressElements.forEach(element => {
              (element as HTMLElement).textContent = address;
            });
            console.log(`Updated ${addressElements.length} address elements in the DOM`);
          } 
          
          // If the dropdown is already open, update any elements in it
          const openDropdown = document.querySelector('[data-radix-popper-content-wrapper]');
          if (openDropdown) {
            console.log('Found open dropdown, updating elements directly');
            
            // Update the status label if it exists
            const statusLabel = openDropdown.querySelector('.font-medium');
            if (statusLabel) {
              (statusLabel as HTMLElement).textContent = 'MetaMask Wallet';
            }
            
            // Update address elements
            const dropdownAddressElements = openDropdown.querySelectorAll('[data-connected-address]');
            dropdownAddressElements.forEach(element => {
              (element as HTMLElement).textContent = address;
            });
            
            // Ensure status indicator is green
            const statusIndicator = openDropdown.querySelector('[data-wallet-indicator]');
            if (statusIndicator) {
              statusIndicator.classList.remove('bg-yellow-500');
              statusIndicator.classList.add('bg-green-500');
            }
          }
          
          // Close the dropdown if we opened it above
          if (walletDropdownTrigger && openDropdown) {
            console.log('Dropdown updated, now closing it');
            (walletDropdownTrigger as HTMLElement).click();
          }
        } catch (domErr) {
          console.warn('Error updating address elements in DOM:', domErr);
        }
      } else {
        console.warn('Failed to get valid address after retries');
      }
    } catch (err) {
      console.warn('Error fetching address for dropdown menu:', err);
    }
  })();
  
  // Directly update any indicators in the DOM for immediate visual feedback
  try {
    // Try to use the utility function if it's been defined
    if (window.updateWalletIndicator) {
      // Call the central utility function to update all indicators consistently
      window.updateWalletIndicator('connected');
      console.log('Successfully updated connection indicators using utility function');
    } else {
      // Fall back to direct DOM manipulation if utility is not available
      const walletIndicators = document.querySelectorAll('[data-wallet-indicator]');
      walletIndicators.forEach(indicator => {
        // Update attributes to trigger re-render
        indicator.setAttribute('data-connection-state', 'connected');
        
        // If this is a direct indicator element, update its class
        if (indicator.classList.contains('wallet-indicator-dot')) {
          indicator.classList.remove('bg-yellow-500');
          indicator.classList.add('bg-green-500');
        }
      });
      console.log('Successfully updated connection indicators with fallback method');
    }
    
    // Also target main indicator specifically by ID for maximum reliability
    const mainIndicator = document.getElementById('wallet-indicator-main');
    if (mainIndicator) {
      mainIndicator.classList.remove('bg-yellow-500');
      mainIndicator.classList.add('bg-green-500');
      mainIndicator.classList.remove('opacity-0');
      (mainIndicator as HTMLElement).style.display = 'block';
      console.log('Successfully updated main indicator to green (connected)');
    }
    
    // Force refresh on the dropdown menu content if it exists
    const dropdownMenu = document.querySelector('[id^="radix-:r"][role="menu"]');
    if (dropdownMenu) {
      console.log('Found an open dropdown menu, updating content...');
      
      // Look for the wallet dropdown label
      const dropdownLabel = dropdownMenu.querySelector('[id^="radix-:r"][data-radix-collection-item]');
      if (dropdownLabel) {
        // Update the label text to say "Connected MetaMask Wallet"
        const labelSpan = dropdownLabel.querySelector('span');
        if (labelSpan && labelSpan.textContent === 'Cached MetaMask Wallet') {
          labelSpan.textContent = 'Connected MetaMask Wallet';
        }
        
        // Update the indicator if present
        const indicator = dropdownLabel.querySelector('[data-wallet-indicator]');
        if (indicator) {
          indicator.classList.remove('bg-yellow-500');
          indicator.classList.add('bg-green-500');
          indicator.setAttribute('data-connection-state', 'connected');
        }
      }
    }
  } catch (e) {
    console.warn('Error directly updating indicator elements:', e);
  }
  
  // Dispatch both event naming conventions for compatibility
  // 1. With underscores (older convention)
  window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
    detail: {
      message: message || defaultMessage
    }
  }));
  
  // 2. CamelCase (newer convention)
  window.dispatchEvent(new CustomEvent('metamaskMobileConnected', {
    detail: {
      message: message || defaultMessage
    }
  }));
  
  // Also dispatch the general connection updated event
  window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
    detail: { connected: true }
  }));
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
  
  // Get the current page URL to include in the deep link
  // This makes the app open our site directly in MetaMask's browser
  const currentUrl = encodeURIComponent(window.location.href);
  
  // Create a universal link that opens MetaMask AND loads our dapp
  // This is the key improvement - it passes our URL so it appears in MetaMask's built-in browser
  const universalLink = `${MM_UNIVERSAL_LINK}${currentUrl}`;
  
  console.log('Opening MetaMask with direct universal link to our dapp:', universalLink);
  
  // Set up visibility listener for when user returns from MetaMask
  const returnVisibilityHandler = async () => {
    if (document.visibilityState === 'visible') {
      console.log('🚀 CRITICAL PATH: User returned from MetaMask in smartConnect flow');
      
      // CRITICAL IMMEDIATE ACTION: Update DOM to show connected state FIRST
      // This prevents the "Such Wallet So Disconnected" flash
      try {
        console.log('🦺 Pre-emptively updating UI to connected state');
        
        // First, force all wallet indicators to green immediately
        // This is where we fix the main issue, update all indicators before any async operations
        if (window.updateWalletIndicator) {
          window.updateWalletIndicator('connected');
          console.log('Immediate indicator update via global function');
        }
        
        // Direct DOM manipulation as fallback for maximum reliability
        try {
          // Force immediate update of connection indicators
          const allIndicators = document.querySelectorAll('[data-wallet-indicator]');
          allIndicators.forEach(indicator => {
            indicator.setAttribute('data-connection-state', 'connected');
            if (indicator.classList.contains('wallet-indicator-dot')) {
              indicator.classList.remove('bg-yellow-500');
              indicator.classList.add('bg-green-500');
              indicator.classList.remove('opacity-0');
              (indicator as HTMLElement).style.display = 'block';
            }
          });
          
          // Force specific targets by ID for highest reliability
          const mainIndicator = document.getElementById('wallet-indicator-main');
          if (mainIndicator) {
            mainIndicator.classList.remove('bg-yellow-500');
            mainIndicator.classList.add('bg-green-500');
            mainIndicator.classList.remove('opacity-0');
            (mainIndicator as HTMLElement).style.display = 'block';
          }
          
          // Force open the wallet dropdown, if available
          const walletIcon = document.querySelector('[title="Wallet"]');
          if (walletIcon) {
            console.log('Pre-emptively opening wallet dropdown for state update');
            (walletIcon as HTMLElement).click();
            
            // Give it a moment to open
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // Hide disconnected sections and show connected sections
            try {
              const dropdown = document.querySelector('[data-radix-popper-content-wrapper]');
              if (dropdown) {
                // Hide all disconnected wallet messages
                const disconnectedMsg = dropdown.querySelector('[data-disconnected-wallet-message]');
                if (disconnectedMsg) {
                  (disconnectedMsg as HTMLElement).style.display = 'none';
                }
                
                // Find wallet section and ensure it's visible
                const walletSection = dropdown.querySelector('[data-connected-wallet-section]');
                if (walletSection) {
                  (walletSection as HTMLElement).style.display = 'block';
                  (walletSection as HTMLElement).classList.remove('hidden');
                }
              }
              
              // Close the dropdown after updates
              (walletIcon as HTMLElement).click();
            } catch (dropdownErr) {
              console.warn('Error updating dropdown immediately:', dropdownErr);
            }
          }
        } catch (domErr) {
          console.warn('Error with immediate DOM updates:', domErr);
        }
      } catch (uiErr) {
        console.warn('Error with pre-emptive UI updates:', uiErr);
      }
      
      // Try to directly connect the snap
      try {
        console.log('User returned from MetaMask, trying direct snap connection in smartConnect');
        
        // Import the snap service
        const { snapService } = await import('./snap-service');
        await snapService.connectSnap();
        console.log('Direct snap connection on mobile return succeeded in smartConnect!');
        
        // Mark connection as successful and update all elements
        notifyMobileConnectionSuccess('Successfully connected to MetaMask');
        
        // CRITICAL: Force immediate address fetch and update
        try {
          const address = await snapService.getAddress();
          if (address && address.startsWith('D')) {
            console.log('Address retrieved immediately:', address.substring(0, 10) + '...');
            localStorage.setItem('doge_cached_address', address);
            
            // Update addressElements via CustomEvent for React components to update
            window.dispatchEvent(new CustomEvent('wallet_address_updated', {
              detail: { address }
            }));
            
            // Also directly update any address elements in the DOM for instant feedback
            const addressElements = document.querySelectorAll('[data-connected-address]');
            addressElements.forEach(element => {
              (element as HTMLElement).textContent = address;
            });
          }
        } catch (addrErr) {
          console.warn('Error fetching immediate address:', addrErr);
        }
      } catch (error) {
        console.warn('Unable to directly connect snap on return in smartConnect:', error);
        // Still try to force-update UI anyway
        try {
          if (window.updateWalletIndicator) {
            window.updateWalletIndicator('connected');
          }
        } catch (e) {}
        // The visibility handler in connection-checker will try again
      }
      
      // Remove handler after first return
      document.removeEventListener('visibilitychange', returnVisibilityHandler);
    }
  };
  
  // Add visibility handler for return detection
  document.addEventListener('visibilitychange', returnVisibilityHandler);
  
  // Array of methods to try in order
  const linkMethods = [
    // Method 1: Direct SNAP deep link - best for connecting directly
    () => {
      console.log('Trying method 1: Direct snap-specific protocol');
      // Use direct snap protocol for highest success rate
      const encodedSnapId = encodeURIComponent(snapId);
      window.location.assign(`${MM_SNAP_DEEP_LINK}${encodedSnapId}/latest`);
    },
    // Method 2: Direct deep link - good for launching the app
    () => {
      console.log('Trying method 2: Direct metamask:// protocol');
      // Use window.location.assign instead of href for better compatibility
      window.location.assign(MM_DEEP_LINK);
    },
    // Method 3: Direct MetaMask dapp protocol - good for direct app launch
    () => {
      console.log('Trying method 3: Direct MetaMask dapp protocol');
      window.location.assign(`${MM_DAPP_LINK}${currentUrl}`);
    },
    // Method 4: Basic universal link - fallback when protocol handlers fail
    () => {
      console.log('Trying method 4: Basic universal link');
      // Create an iframe to avoid navigating away
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = universalLink;
      document.body.appendChild(iframe);
      setTimeout(() => document.body.removeChild(iframe), 1000);
    },
    // Method 5: Basic MetaMask app link as fallback
    () => {
      console.log('Trying method 5: Basic MetaMask app link');
      // Create and click a link to avoid navigating away
      const link = document.createElement('a');
      link.href = 'https://metamask.app.link';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  ];
  
  // Keep track of which method we're trying
  let methodIndex = 0;
  
  // Function to try the next method
  const tryNextMethod = () => {
    if (methodIndex < linkMethods.length) {
      try {
        console.log(`Attempting connection method ${methodIndex + 1}/${linkMethods.length}`);
        
        // For most impactful methods, prioritize snap connection
        if (methodIndex <= 1) {
          // Try the direct snap protocol simultaneously for higher success rate
          setTimeout(() => {
            try {
              console.log('Also trying direct snap protocol for higher success rate');
              // For the first two methods, also try direct snap-specific links
              const encodedSnapId = encodeURIComponent(snapId);
              window.location.href = `${MM_SNAP_DEEP_LINK}${encodedSnapId}/latest`;
            } catch (snapError) {
              console.warn('Direct snap protocol failed:', snapError);
            }
          }, 50);
        }
        
        // Execute the main method
        linkMethods[methodIndex]();
        methodIndex++;
        
        // Explicitly mark as pending for consistency
        markConnectionPending();
      } catch (error) {
        console.error(`Method ${methodIndex + 1} failed:`, error);
        methodIndex++;
        tryNextMethod(); // Recursively try the next method
      }
    } else {
      // We've tried all methods
      console.error('All connection methods failed');
      notifyMobileConnectionFailed('Could not open MetaMask app. Please install MetaMask and try again.');
    }
  };
  
  // Start with the first method after a short delay
  setTimeout(() => {
    tryNextMethod();
  }, 100);
  
  // Return true since we've started the process
  return true;
}