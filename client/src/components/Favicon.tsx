import React from 'react';
import { Helmet } from 'react-helmet';

/**
 * Favicon component that properly sets up icons and web app manifest
 * for both Replit webview and external browsers
 */
export default function Favicon() {
  // Base URL that works in both Replit webview and external browsers
  const baseUrl = window.location.origin;
  
  return (
    <Helmet>
      <link rel="icon" href={`${baseUrl}/DogeWallet_icon.png`} />
      <link rel="apple-touch-icon" href={`${baseUrl}/DogeWallet_icon.png`} />
      <meta name="theme-color" content="#f7931a" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <title>DogeWallet - Your Dogecoin Companion</title>
    </Helmet>
  );
}