// Degentralized Wallet - Chrome Extension Background Service Worker

// Install event
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Degentralized Wallet installed:', details.reason);
  
  if (details.reason === 'install') {
    // First time installation
    chrome.storage.local.set({
      initialized: false,
      lastSync: null,
      walletVersion: '1.0.0'
    });
  }
});

// Listen for messages from popup/content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  if (request.action === 'getWalletData') {
    // Retrieve wallet data from storage
    chrome.storage.local.get(['walletData'], (result) => {
      sendResponse({ success: true, data: result.walletData });
    });
    return true; // Keep channel open for async response
  }
  
  if (request.action === 'syncSPV') {
    // Trigger SPV node synchronization
    console.log('Starting SPV sync in background...');
    sendResponse({ success: true, message: 'SPV sync started' });
    return true;
  }
  
  if (request.action === 'signTransaction') {
    // Handle transaction signing
    console.log('Transaction signing requested');
    sendResponse({ success: true, message: 'Sign transaction flow initiated' });
    return true;
  }
});

// Periodic sync (every 10 minutes)
chrome.alarms.create('periodicSync', { periodInMinutes: 10 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'periodicSync') {
    console.log('Running periodic SPV sync check...');
    // Implement periodic sync logic here
  }
});

// Keep service worker alive
const keepAlive = () => {
  chrome.storage.local.get(['keepAlive'], () => {
    setTimeout(keepAlive, 20000); // Ping every 20 seconds
  });
};

keepAlive();
