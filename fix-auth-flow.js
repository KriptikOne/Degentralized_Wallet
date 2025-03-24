/**
 * Authentication Flow Fix Script
 * 
 * This script addresses the issue where the authentication flow doesn't follow
 * the expected sequence. It properly resets the authentication state and gives
 * options to test different scenarios.
 * 
 * Usage:
 * - Run this script in the browser console to fix authentication issues
 * - Select the option that matches your testing needs
 */

// Define current authentication state
const currentState = {
  isLoggedIn: localStorage.getItem('doge_logged_in') === 'true',
  hasUsers: localStorage.getItem('doge_users') !== null,
  hasCurrentUser: localStorage.getItem('doge_current_user') !== null,
  hasSecurity: localStorage.getItem('doge_security_settings') !== null,
  demoMode: localStorage.getItem('doge_demo_mode') === 'true',
};

// Log the current state
console.log('Current Authentication State:');
console.log(JSON.stringify(currentState, null, 2));

// Options for testing
const testOptions = [
  {
    name: 'Reset All Auth (Start Fresh)',
    description: 'Clear all auth-related data. App will start at login screen.',
    action: () => {
      // Clear all auth data
      localStorage.removeItem('doge_logged_in');
      localStorage.removeItem('doge_users');
      localStorage.removeItem('doge_current_user');
      localStorage.removeItem('doge_security_settings');
      localStorage.removeItem('doge_demo_mode');
      
      console.log('🧹 Cleared all authentication state');
      console.log('✅ App will now start with the login screen');
    }
  },
  {
    name: 'Setup Demo Mode',
    description: 'Start in demo mode with creator wallet.',
    action: () => {
      // Set up demo mode with creator's wallet data
      localStorage.setItem('doge_logged_in', 'true');
      localStorage.setItem('doge_demo_mode', 'true');
      
      // Set up demo wallet with creator's address
      const creatorWallet = {
        id: 1,
        name: "Creator's Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        balance: "420.69",
        network: "mainnet",
        createdAt: new Date().toISOString()
      };
      
      // Set up demo user profile
      const creatorProfile = {
        username: "DogeCreator",
        email: "creator@dogewallet.app",
        profilePicture: "/generated-icon.png",
        bio: "Creator of the DogeWallet app",
        socialLinks: {
          twitter: "dogewallet",
          github: "dogewallet"
        }
      };
      
      // Clear existing security settings to avoid authentication prompts
      localStorage.removeItem('doge_security_settings');
      
      // Save demo data to localStorage
      localStorage.setItem('doge_wallets', JSON.stringify([creatorWallet]));
      localStorage.setItem('doge_current_wallet', '1');
      localStorage.setItem('doge_cached_address', creatorWallet.address);
      localStorage.setItem('doge_cached_balance', creatorWallet.balance);
      localStorage.setItem('doge_current_user', JSON.stringify(creatorProfile));
      
      console.log('🎭 Demo mode enabled with creator wallet');
      console.log('✅ App will now skip login and authentication');
    }
  },
  {
    name: 'Test Password Protection',
    description: 'Create minimal account with password security.',
    action: () => {
      // Set up minimal user
      const testUser = {
        username: "TestUser",
        password: "password123",
        email: "test@example.com",
        createdAt: new Date().toISOString()
      };
      
      localStorage.setItem('doge_users', JSON.stringify([testUser]));
      localStorage.setItem('doge_current_user', JSON.stringify({
        username: testUser.username,
        email: testUser.email
      }));
      
      // Set minimal security settings with password
      const securitySettings = {
        passwordProtection: true,
        pinProtection: false,
        password: "password123",
        requireOnStartup: true,
        requireForTransactions: true,
        inactivityTimeout: 15
      };
      
      // Set logged in flag
      localStorage.setItem('doge_logged_in', 'true');
      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      
      console.log('🔒 Password protection enabled with test user');
      console.log('✅ App will now require password authentication');
    }
  },
  {
    name: 'Test PIN Protection',
    description: 'Create minimal account with PIN security.',
    action: () => {
      // Set up minimal user
      const testUser = {
        username: "PinUser",
        password: "password123",
        email: "pin@example.com",
        createdAt: new Date().toISOString()
      };
      
      localStorage.setItem('doge_users', JSON.stringify([testUser]));
      localStorage.setItem('doge_current_user', JSON.stringify({
        username: testUser.username,
        email: testUser.email
      }));
      
      // Set minimal security settings with PIN
      const securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        pin: "1234",
        requireOnStartup: true,
        requireForTransactions: true,
        inactivityTimeout: 15
      };
      
      // Set logged in flag
      localStorage.setItem('doge_logged_in', 'true');
      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      
      console.log('🔢 PIN protection enabled with test user');
      console.log('✅ App will now require PIN authentication');
    }
  }
];

// Simple function to create option menu UI
function createOptionUI() {
  // Remove any existing UI
  const existingUI = document.getElementById('auth-fix-ui');
  if (existingUI) existingUI.remove();
  
  // Create container
  const container = document.createElement('div');
  container.id = 'auth-fix-ui';
  container.style.position = 'fixed';
  container.style.top = '20px';
  container.style.right = '20px';
  container.style.backgroundColor = '#fff';
  container.style.border = '1px solid #ccc';
  container.style.borderRadius = '8px';
  container.style.padding = '16px';
  container.style.zIndex = '9999';
  container.style.minWidth = '300px';
  container.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
  
  // Add header
  const header = document.createElement('h3');
  header.textContent = 'Authentication Flow Fix';
  header.style.margin = '0 0 12px 0';
  header.style.fontSize = '16px';
  header.style.borderBottom = '1px solid #eee';
  header.style.paddingBottom = '8px';
  container.appendChild(header);
  
  // Add options
  testOptions.forEach((option, index) => {
    const btn = document.createElement('button');
    btn.textContent = option.name;
    btn.style.display = 'block';
    btn.style.width = '100%';
    btn.style.marginBottom = '8px';
    btn.style.padding = '8px 12px';
    btn.style.backgroundColor = '#f0f0f0';
    btn.style.border = '1px solid #ddd';
    btn.style.borderRadius = '4px';
    btn.style.cursor = 'pointer';
    btn.style.textAlign = 'left';
    
    btn.onmouseover = () => {
      btn.style.backgroundColor = '#e0e0e0';
    };
    
    btn.onmouseout = () => {
      btn.style.backgroundColor = '#f0f0f0';
    };
    
    btn.onclick = () => {
      option.action();
      // Force reload after selection
      setTimeout(() => {
        window.location.reload();
      }, 500);
    };
    
    const description = document.createElement('p');
    description.textContent = option.description;
    description.style.margin = '0 0 12px 0';
    description.style.fontSize = '12px';
    description.style.color = '#666';
    
    container.appendChild(btn);
    container.appendChild(description);
  });
  
  // Add close button
  const closeBtn = document.createElement('button');
  closeBtn.textContent = 'Close';
  closeBtn.style.padding = '8px 12px';
  closeBtn.style.backgroundColor = '#f0f0f0';
  closeBtn.style.border = '1px solid #ddd';
  closeBtn.style.borderRadius = '4px';
  closeBtn.style.cursor = 'pointer';
  closeBtn.style.marginTop = '8px';
  
  closeBtn.onclick = () => {
    container.remove();
  };
  
  container.appendChild(closeBtn);
  document.body.appendChild(container);
}

// Initialize the UI
createOptionUI();