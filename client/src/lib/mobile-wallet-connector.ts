/**
 * Mobile Wallet Connector
 * 
 * This module provides functionality to connect to MetaMask on mobile devices
 * by using deep linking to open the MetaMask mobile app.
 */

const MM_UNIVERSAL_LINK = 'https://metamask.app.link';
const MM_DEEP_LINK = 'metamask://';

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
 * @returns The formatted deep link URL
 */
export function createMetaMaskDeepLink(path?: string, params?: Record<string, string>): string {
  // Start with the universal link (works better on iOS)
  let url = MM_UNIVERSAL_LINK;
  
  // Add the path if provided
  if (path) {
    url += path.startsWith('/') ? path : `/${path}`;
  }
  
  // Add parameters if provided
  if (params && Object.keys(params).length > 0) {
    const queryString = Object.entries(params)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    
    url += url.includes('?') ? `&${queryString}` : `?${queryString}`;
  }
  
  return url;
}

/**
 * Opens MetaMask mobile app on mobile devices
 * @param fallbackUrl URL to redirect to if deep linking fails
 * @returns true if deep linking was attempted
 */
export function openMetaMaskMobile(fallbackUrl?: string): boolean {
  // Only proceed if this is a mobile device
  if (!isMobileDevice()) return false;
  
  // If using a mobile browser that has MetaMask extension, don't deep link
  if (hasMetaMaskExtension()) return false;
  
  // Create deep links - use both formats for maximum compatibility
  const universalLink = MM_UNIVERSAL_LINK;
  const deepLink = MM_DEEP_LINK;
  
  console.log('Attempting to open MetaMask on mobile device');
  
  // Create an invisible iframe to attempt to launch the app without navigating away
  // This is a common technique for deep linking that doesn't navigate away from the current page
  try {
    // First try with the deep link protocol which is more direct
    console.log('Attempting direct protocol link:', deepLink);
    
    // Create hidden iframe
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = deepLink;
    document.body.appendChild(iframe);
    
    // Remove iframe after a short delay
    setTimeout(() => {
      document.body.removeChild(iframe);
      
      // If we're still here, try the universal link as a backup in a new window/tab
      // This keeps our app open while still trying to launch MetaMask
      console.log('Attempting universal link as backup:', universalLink);
      window.open(universalLink, '_blank');
    }, 500);
    
    return true;
  } catch (e) {
    console.error('Initial deep link approach failed:', e);
    
    // Fallback to direct location change as last resort
    try {
      console.log('Falling back to direct location change');
      // Try universal link first as it works better on iOS
      window.location.href = universalLink;
      return true;
    } catch (e2) {
      console.error('All deep linking attempts failed:', e2);
      return false;
    }
  }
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