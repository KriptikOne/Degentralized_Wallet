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
  
  // Create deep links
  const universalLink = MM_UNIVERSAL_LINK;
  const deepLink = MM_DEEP_LINK;
  
  // For security, we don't want to do this in an in-app browser
  if (isInAppBrowser()) {
    // If we're in an in-app browser, inform the user to open in their regular browser
    // NOTE: We're just informing, but still allowing the attempt for testing purposes
    console.log('In-app browser detected. Opening MetaMask may not work correctly.');
    // Don't return here so we still try to open MetaMask even in in-app browsers
  }
  
  // Try to open the MetaMask app
  setTimeout(() => {
    // After a delay, check if we need to redirect to fallback
    const redirectToFallback = () => {
      if (fallbackUrl) {
        window.location.href = fallbackUrl;
      }
    };
    
    // Set a timeout to redirect to fallback if the app doesn't open
    setTimeout(redirectToFallback, 2500);
  }, 100);
  
  // Try deep linking - first with universal link, then with deep link as fallback
  try {
    console.log('Attempting to open MetaMask via Universal Link:', universalLink);
    window.location.href = universalLink;
    return true;
  } catch (e) {
    console.error('Universal link failed:', e);
    try {
      console.log('Attempting to open MetaMask via deep link:', deepLink);
      window.location.href = deepLink;
      return true;
    } catch (e2) {
      console.error('Failed to open MetaMask app:', e2);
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
    return 'Please open this page in your device\'s regular browser (Safari, Chrome, etc.) to connect to MetaMask.';
  }
  
  if (isMobileDevice()) {
    return 'You\'ll be redirected to the MetaMask app to approve the connection.';
  }
  
  return '';
}