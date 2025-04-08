import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import { Plus, Upload, ChevronRight, Settings, Wallet, Edit2, LogOut, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { secureStorage } from "@/lib/secure-storage";
import { useEffect, useState } from "react";
import { type SecureWallet } from "@/lib/secure-storage";
import { useMetaMaskSnap } from "@/hooks/use-metamask-snap";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * CRITICAL FIX: Utility function to force indicator updates in the DOM
 * This ensures the indicator shows the correct state without requiring a page refresh
 * @param state 'connected', 'cached', or 'disconnected'
 */
export function updateWalletIndicator(state: 'connected' | 'cached' | 'disconnected' | 'connecting' | 'failed'): void {
  // Add small delay to ensure DOM is ready
  setTimeout(() => {
    // Target main indicator
    const mainIndicator = document.getElementById('wallet-indicator-main');
    
    if (mainIndicator) {
      // Reset all states first
      mainIndicator.classList.remove('bg-green-500');
      mainIndicator.classList.remove('bg-yellow-500');
      mainIndicator.classList.remove('opacity-0');
      
      // Apply appropriate class based on state
      if (state === 'connected') {
        mainIndicator.classList.add('bg-green-500');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to green (connected)');
      } else if (state === 'cached') {
        mainIndicator.classList.add('bg-yellow-500');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to yellow (cached)');
      } else if (state === 'connecting') {
        // For connecting state, use pulsing yellow
        mainIndicator.classList.add('bg-yellow-500', 'animate-pulse');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to pulsing yellow (connecting)');
      } else if (state === 'failed') {
        // For failed state, use red
        mainIndicator.classList.add('bg-red-500');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to red (failed)');
      } else {
        // Default for disconnected state
        mainIndicator.classList.add('opacity-0');
        (mainIndicator as HTMLElement).style.display = 'none';
        console.log('Successfully hid main wallet indicator (disconnected)');
      }
    }
    
    // Always make the wallet section visible, regardless of connection state
    const walletSection = document.querySelector('[data-connected-wallet-section]');
    if (walletSection) {
      (walletSection as HTMLElement).classList.remove('hidden');
    }
    
    // Update any matching data-wallet-indicator elements
    const walletIndicators = document.querySelectorAll('[data-wallet-indicator]');
    walletIndicators.forEach(indicator => {
      indicator.setAttribute('data-connection-state', state);
      
      // If this is a direct indicator element with classes, update them
      if (indicator.classList.contains('wallet-indicator-dot')) {
        // Clear all possible states first
        indicator.classList.remove('bg-green-500');
        indicator.classList.remove('bg-yellow-500');
        indicator.classList.remove('bg-red-500');
        indicator.classList.remove('animate-pulse');
        
        // Apply the appropriate state
        if (state === 'connected') {
          indicator.classList.add('bg-green-500');
        } else if (state === 'cached') {
          indicator.classList.add('bg-yellow-500');
        } else if (state === 'connecting') {
          indicator.classList.add('bg-yellow-500', 'animate-pulse');
        } else if (state === 'failed') {
          indicator.classList.add('bg-red-500');
        }
      }
    });
    
    // Make sure the dropdown menu is refreshed to show the updated content
    // This is a common issue - the menu needs to be closed and reopened to reflect changes
    const walletButton = document.querySelector('[data-wallet-button]');
    if (walletButton) {
      // Force the dropdown to refresh its content next time it's opened
      const event = new CustomEvent('doge-wallet-state-updated', { detail: { state } });
      document.dispatchEvent(event);
      console.log(`Dispatched wallet state update event: ${state}`);
    }
  }, 10);
}
import { Badge } from "@/components/ui/badge";
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";
import { NotificationIcon } from "./NotificationIcon";

// Define the security settings type for use throughout the component
interface SecuritySettings {
  passwordProtection: boolean;
  pinProtection: boolean;
  password?: string;
  pin?: string;
  requireOnStartup: boolean;
  autoLock: boolean;
  inactivityTimeout: number;
}

export default function NavHeader() {
  const [, navigate] = useLocation();
  const [wallets, setWallets] = useState<SecureWallet[]>([]);
  const [currentWalletId, setCurrentWalletId] = useState<number | null>(null);
  const { isConnected, hasAttemptedConnection, isConnectedFromMetaMask, disconnectSnap } = useMetaMaskSnap();
  const [renameOpen, setRenameOpen] = useState(false);
  const [currentWalletName, setCurrentWalletName] = useState("");
  const [selectedWallet, setSelectedWallet] = useState<number | null>(null);
  const { toast } = useToast();
  const [connectedAddress, setConnectedAddress] = useState<string | null>(null);
  const [disconnectDialogOpen, setDisconnectDialogOpen] = useState(false);
  const [disconnectNodeDialogOpen, setDisconnectNodeDialogOpen] = useState(false);

  useEffect(() => {
    const loadWallets = () => {
      setWallets(secureStorage.getWallets());
      setCurrentWalletId(secureStorage.getCurrentWallet());
    };

    loadWallets();
    window.addEventListener('storage', loadWallets);
    return () => window.removeEventListener('storage', loadWallets);
  }, []);

  // CRITICAL FIX: Add special handler for displaying yellow indicator properly
  // This ensures the cached (yellow) indicator always shows correctly
  useEffect(() => {
    // Check for cached state with useEffect to ensure it runs after render
    const isDirectlyConnected = isConnected || 
                              isConnectedFromMetaMask || 
                              localStorage.getItem('doge_metamask_connected') === 'true';
    
    const isUsingCached = localStorage.getItem('doge_using_cached_address') === 'true';
    
    // Determine which indicator state to show
    if (isDirectlyConnected) {
      console.log('Green indicator check - activating connected (green) state');
      updateWalletIndicator('connected');
    }
    else if (!isDirectlyConnected && isUsingCached) {
      console.log('Yellow indicator check - activating cached (yellow) state');
      updateWalletIndicator('cached');
    } 
    else {
      console.log('No indicator check - no wallet connected');
      updateWalletIndicator('disconnected');
    }
    
    // Register the utility function globally for access from other files
    (window as any)['updateWalletIndicator'] = updateWalletIndicator;
  }, [isConnected, isConnectedFromMetaMask]);

  useEffect(() => {
    const fetchConnectedAddress = async () => {
      if (isConnected) {
        try {
          console.log('Fetching connected address - isConnected state:', isConnected);
          const address = await snapService.getAddress();
          
          if (address && address.startsWith('D')) {
            console.log('Valid address received from snap:', address);
            setConnectedAddress(address);
            
            // Cache the address for offline use and for other components
            localStorage.setItem('doge_cached_address', address);
            localStorage.setItem('doge_metamask_connected', 'true');
            
            // Save the wallet to the saved wallets list automatically
            console.log('Saving connected MetaMask wallet to saved wallets list');
            secureStorage.saveCachedMetaMaskWallet(address);
            setWallets(secureStorage.getWallets());
            
            // Dispatch event for other components to update
            window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
              detail: { connected: true, address }
            }));
          } else {
            console.warn('Invalid or missing address from snap');
            
            // Try to use cached address as fallback
            const cachedAddress = localStorage.getItem('doge_cached_address');
            if (cachedAddress && cachedAddress.startsWith('D')) {
              console.log('Using cached address as fallback:', cachedAddress);
              setConnectedAddress(cachedAddress);
              
              // Make sure the cached wallet is saved in the saved wallets list
              if (!secureStorage.getWalletByAddress(cachedAddress)) {
                console.log('Saving cached address to saved wallets list (fallback case)');
                secureStorage.saveCachedMetaMaskWallet(cachedAddress);
                setWallets(secureStorage.getWallets());
              }
            } else {
              setConnectedAddress(null);
            }
          }
        } catch (error) {
          console.error('Error fetching connected address:', error);
          
          // Try to use cached address as fallback
          const cachedAddress = localStorage.getItem('doge_cached_address');
          if (cachedAddress && cachedAddress.startsWith('D')) {
            console.log('Using cached address after error:', cachedAddress);
            setConnectedAddress(cachedAddress);
            
            // Make sure the cached wallet is saved to appear in saved wallets list
            if (!secureStorage.getWalletByAddress(cachedAddress)) {
              console.log('Saving cached address to saved wallets list (after error)');
              secureStorage.saveCachedMetaMaskWallet(cachedAddress);
              setWallets(secureStorage.getWallets());
            }
          } else {
            setConnectedAddress(null);
          }
        }
      } else {
        // Not connected - check if we have a cached address and a user profile
        const cachedAddress = localStorage.getItem('doge_cached_address');
        const hasProfile = localStorage.getItem('doge_logged_in') === 'true';
        const hasWallet = secureStorage.getWallets().length > 0;
        
        if (cachedAddress && cachedAddress.startsWith('D') && (hasProfile || hasWallet)) {
          console.log('Using cached address for returning user:', cachedAddress);
          setConnectedAddress(cachedAddress);
          
          // Remember we're using cached state
          localStorage.setItem('doge_using_cached_address', 'true');
          
          // Make sure the cached wallet is saved in the saved wallets list
          // this ensures it appears in the saved wallets dropdown section
          if (!secureStorage.getWalletByAddress(cachedAddress)) {
            console.log('Saving cached address to saved wallets list');
            secureStorage.saveCachedMetaMaskWallet(cachedAddress);
            setWallets(secureStorage.getWallets());
          }
        } else {
          console.log('No valid cached address found or user has no profile/wallet');
          setConnectedAddress(null);
          localStorage.removeItem('doge_using_cached_address');
          
          // Clear any stale flags to ensure fresh experience
          localStorage.removeItem('doge_metamask_connected');
          localStorage.removeItem('doge_cached_address');
        }
      }
    };
    
    fetchConnectedAddress();
    
    // Set up listener for various connection events
    const handleConnectionUpdated = () => {
      console.log('Connection event detected, refreshing address');
      fetchConnectedAddress();
    };
    
    // Handle wallet address updates - for more direct updates
    const handleWalletAddressUpdated = (event: CustomEvent) => {
      console.log('Wallet address updated event detected, updating dropdown immediately');
      if (event.detail && event.detail.address) {
        // Set the connected address directly without a full fetch
        const address = event.detail.address;
        setConnectedAddress(address);
        console.log('Updated wallet dropdown with address:', address);
        
        // Save wallet to saved wallets list for display in dropdown
        if (address && address.startsWith('D')) {
          console.log('Saving/updating wallet in wallet address update event');
          secureStorage.saveCachedMetaMaskWallet(address);
          setWallets(secureStorage.getWallets());
          
          // Cache the address for future use
          localStorage.setItem('doge_cached_address', address);
          localStorage.setItem('doge_metamask_connected', 'true');
        }
      } else {
        // Fall back to full address fetch if no address provided in event
        fetchConnectedAddress();
      }
    };
    
    // Handle wallet balance update events
    const handleWalletBalanceUpdated = (event: CustomEvent) => {
      console.log('Wallet balance updated event detected');
      if (event.detail && event.detail.balance) {
        console.log('New balance received:', event.detail.balance);
        
        // Save the cached wallet with updated balance to ensure it appears in the saved wallets list
        const address = localStorage.getItem('doge_cached_address');
        if (address && address.startsWith('D')) {
          console.log('Saving/updating cached wallet with latest balance data');
          secureStorage.saveCachedMetaMaskWallet(address, event.detail.balance);
          
          // Update wallets list in state to reflect changes
          setWallets(secureStorage.getWallets());
        }
        
        // Ensure wallet indicator is properly updated with connected state
        if (window.updateWalletIndicator && localStorage.getItem('doge_metamask_connected') === 'true') {
          updateWalletIndicator('connected');
        } else if (window.updateWalletIndicator && localStorage.getItem('doge_using_cached_address') === 'true') {
          updateWalletIndicator('cached');
        }
        
        // Update the wallet dropdown by forcing a refresh on next open
        const walletButton = document.querySelector('[data-wallet-button]');
        if (walletButton) {
          const updateEvent = new CustomEvent('doge-wallet-state-updated', { 
            detail: { balance: event.detail.balance } 
          });
          document.dispatchEvent(updateEvent);
          console.log('Dispatched wallet dropdown refresh event with new balance');
        }
      }
    };
    
    // Listen for relevant connection events
    window.addEventListener('metamask_mobile_connected', handleConnectionUpdated);
    window.addEventListener('metamaskMobileConnected', handleConnectionUpdated);
    window.addEventListener('metamask_connection_updated', handleConnectionUpdated);
    window.addEventListener('ethereum#initialized', handleConnectionUpdated);
    window.addEventListener('wallet_disconnected', handleConnectionUpdated);
    window.addEventListener('wallet_address_updated', handleWalletAddressUpdated as EventListener);
    window.addEventListener('wallet_balance_updated', handleWalletBalanceUpdated as EventListener);
    window.addEventListener('storage', event => {
      // Listen for specific storage events related to wallet/profile
      if (event.key === 'doge_logged_in' || event.key === 'doge_cached_address') {
        console.log('Storage event detected that might affect wallet status:', event.key);
        fetchConnectedAddress();
      }
    });
    
    return () => {
      window.removeEventListener('metamask_mobile_connected', handleConnectionUpdated);
      window.removeEventListener('metamaskMobileConnected', handleConnectionUpdated);
      window.removeEventListener('metamask_connection_updated', handleConnectionUpdated);
      window.removeEventListener('ethereum#initialized', handleConnectionUpdated);
      window.removeEventListener('wallet_disconnected', handleConnectionUpdated);
      window.removeEventListener('wallet_address_updated', handleWalletAddressUpdated as EventListener);
      window.removeEventListener('wallet_balance_updated', handleWalletBalanceUpdated as EventListener);
      window.removeEventListener('storage', event => {
        if (event.key === 'doge_logged_in' || event.key === 'doge_cached_address') {
          fetchConnectedAddress();
        }
      });
    };
  }, [isConnected]);

  const handleSwitchWallet = (walletId: number) => {
    secureStorage.setCurrentWallet(walletId);
    setCurrentWalletId(walletId);
  };

  const handleRenameWallet = (walletId: number, currentName: string) => {
    setSelectedWallet(walletId);
    setCurrentWalletName(currentName);
    setRenameOpen(true);
  };

  const handleDisconnectWallet = async () => {
    try {
      // Disconnect from snap
      await disconnectSnap();
      
      // Check if we have a user profile or saved wallet before clearing address
      const hasProfile = localStorage.getItem('doge_logged_in') === 'true';
      const hasWallets = secureStorage.getWallets().length > 0;
      
      // Update wallet presence flag for other components to use
      if (hasWallets) {
        localStorage.setItem('doge_has_wallets', 'true');
      } else {
        localStorage.removeItem('doge_has_wallets');
      }
      
      // Different disconnection behavior based on profile/wallet state
      if (!hasProfile && !hasWallets) {
        // If no profile or wallets, do a complete reset to blank state
        console.log('No profile or wallets - clearing all cached wallet data');
        localStorage.removeItem('doge_cached_address');
        localStorage.removeItem('doge_using_cached_address');
        
        // Use the centralized utility function to ensure consistent handling for disconnected state
        updateWalletIndicator('disconnected');
      } else {
        // Keep the cached address since user has a profile/wallet
        console.log('Profile or wallets exist - keeping cached address for later use');
        // Mark as using cached instead of active connection
        localStorage.setItem('doge_using_cached_address', 'true');
        
        // Use the centralized utility function to ensure consistent handling for cached state
        updateWalletIndicator('cached');
      }
      
      // Mark as disconnected in any case
      localStorage.setItem('doge_metamask_connected', 'false');
      localStorage.setItem('doge_connection_state', 'disconnected');
      
      // Dispatch wallet disconnection event
      window.dispatchEvent(new CustomEvent('wallet_disconnected', {
        detail: { disconnected: true }
      }));
      
      // Ensure the toast message is visible to the user
      setTimeout(() => {
        // Close dialog if open
        setDisconnectDialogOpen(false);
        
        // Show success message with a slight delay to ensure it appears after dialog closes
        toast({
          title: "Success",
          description: "Wallet disconnected successfully",
        });
      }, 100);
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      toast({
        title: "Error",
        description: "Failed to disconnect wallet",
        variant: "destructive",
      });
    }
  };

  const saveWalletName = () => {
    if (selectedWallet && currentWalletName.trim()) {
      const updatedWallets = secureStorage.getWallets().map(wallet => 
        wallet.id === selectedWallet ? { ...wallet, name: currentWalletName.trim() } : wallet
      );
      secureStorage.saveWallets(updatedWallets);
      setWallets(updatedWallets);
      setRenameOpen(false);
      toast({ title: "Wallet renamed successfully" });
    }
  };

  return (
    <header className="border-b dark:border-gray-800 sticky top-0 z-50 bg-background">
      <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-3">
        <nav className="flex items-center justify-between">
          {/* Left side - Theme Toggle and Settings */}
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate("/settings")}
              title="Settings"
              className="h-8 w-8 sm:h-9 sm:w-9"
            >
              <Settings className="h-4 w-4 sm:h-5 sm:w-5 doge-glow-strong" />
            </Button>
          </div>

          {/* Center - Logo and Name */}
          <div className="flex justify-center">
            <Button
              variant="ghost"
              className="flex items-center gap-1 sm:gap-2 text-base sm:text-xl font-bold text-primary p-0 hover:bg-transparent"
              onClick={() => navigate("/")}
            >
              <img 
                src="/DogeWallet_icon.png" 
                alt="Đegentralized Logo" 
                className="h-5 w-5 sm:h-6 sm:w-6 doge-logo-glow" 
              />
              <span className="hidden sm:inline doge-glow-text-strong">Đegentralized</span>
              <span className="sm:hidden doge-glow-text-strong">Đegentralized</span>
            </Button>
          </div>

          {/* Right side - User and Wallet */}
          <div className="flex items-center gap-1 sm:gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  title="User Account" 
                  className="relative flex items-center h-8 w-8 sm:h-9 sm:w-9"
                >
                  {/* Show test mode user with purple indicator */}
                  {localStorage.getItem("doge_logged_in") === "true" && 
                   (localStorage.getItem("doge_test_mode") === "true" || 
                    localStorage.getItem("doge_demo_mode") === "true") && (
                    <div className="w-2 h-2 bg-purple-500 rounded-full absolute top-0 right-0" />
                  )}
                  {/* Show regular user with green indicator */}
                  {localStorage.getItem("doge_logged_in") === "true" && 
                   !(localStorage.getItem("doge_test_mode") === "true" || 
                     localStorage.getItem("doge_demo_mode") === "true") && 
                   (localStorage.getItem("doge_current_user") !== null && 
                    localStorage.getItem("doge_current_user") !== "null") && (
                    <div className="w-2 h-2 bg-green-500 rounded-full absolute top-0 right-0" />
                  )}
                  <User className="h-4 w-4 sm:h-5 sm:w-5 doge-glow-strong" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {localStorage.getItem("doge_logged_in") === "true" ? (
                  <>
                    <DropdownMenuLabel>User Account</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => navigate("/profile")}>
                      <User className="mr-2 h-4 w-4 doge-glow-strong" />
                      View Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/settings/profile")}>
                      <Edit2 className="mr-2 h-4 w-4 doge-glow-strong" />
                      Edit Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/signup")}>
                      <User className="mr-2 h-4 w-4 doge-glow-strong" />
                      Create New Profile
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={() => {
                        // Check if we're in test or demo mode
                        const isTestMode = localStorage.getItem("doge_test_mode") === "true";
                        const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
                        
                        // If in test/demo mode, preserve the auth type for login tests
                        if (isTestMode || isDemoMode) {
                          const testAuthType = localStorage.getItem("doge_test_auth_type");
                          if (testAuthType) {
                            // Store this so it persists across logout/login
                            localStorage.setItem("doge_test_auth_type", testAuthType);
                            console.log(`Preserving test/demo mode settings during logout - Auth type: ${testAuthType}`);
                            
                            // CRITICAL FIX: Set special flags based on auth type to ensure proper flow after logout
                            if (testAuthType === "pin") {
                              // For PIN-only auth, ensure we show the PIN tab after logout and stay there
                              localStorage.setItem("doge_post_logout_pin_auth", "true");
                              localStorage.setItem("doge_force_pin_tab", "true");
                              localStorage.setItem("doge_active_auth_tab", "pin");
                              localStorage.setItem("doge_pin_auth_in_progress", "true");
                              // Mark password as already verified for PIN-only auth
                              localStorage.setItem("doge_password_verified", "true");
                              // Set security settings to ensure PIN-only auth
                              const securitySettings = localStorage.getItem("doge_security_settings");
                              if (securitySettings) {
                                try {
                                  const settings = JSON.parse(securitySettings);
                                  settings.passwordProtection = false;
                                  settings.pinProtection = true;
                                  settings.pin = "4269"; // Test PIN
                                  localStorage.setItem("doge_security_settings", JSON.stringify(settings));
                                  console.log("🔧 Updated security settings for PIN-only auth after logout");
                                  
                                  // Reset verification flags to ensure fresh verification
                                  localStorage.removeItem("doge_pin_verified");
                                  localStorage.removeItem("doge_pin_manually_entered");
                                  localStorage.removeItem("doge_security_unlocked");
                                } catch (error) {
                                  console.error("Error updating security settings:", error);
                                }
                              }
                              console.log("🔧 Setting special flags for PIN-only auth after logout");
                            } 
                            else if (testAuthType === "two_factor") {
                              // For two-factor auth, mark this as a fresh session to show combined screen
                              localStorage.setItem("doge_fresh_2fa_session", "true");
                              localStorage.setItem("doge_force_tab_combo", "true");
                              localStorage.setItem("doge_show_tab_combo", "true");
                              localStorage.setItem("doge_active_auth_tab", "both");
                              console.log("🔧 Setting special flags for two-factor auth after logout");
                            }
                          } else {
                            console.log("Preserving user credentials during logout for later login");
                          }
                        }
                        
                        // Set logged out state
                        localStorage.setItem("doge_logged_in", "false");
                        localStorage.setItem("doge_security_unlocked", "false");
                        
                        // IMPROVED CLEANUP: Perform a more thorough cleanup of auth state
                        // Create a list of core authentication flags that should be reset
                        const authFlags = [
                          "doge_password_verified",
                          "doge_pin_verified",
                          "doge_password_manually_entered",
                          "doge_pin_manually_entered",
                          "doge_security_unlocked",
                          "doge_auth_completion_pending",
                          "doge_auth_completion_timestamp",
                          "doge_pin_auth_in_progress",
                          "doge_emergency_nav_required",
                          "doge_force_redirect_to_wallet",
                          "doge_fresh_login_after_logout"
                        ];
                        
                        // Clear all auth flags except when explicitly preserving for PIN-only auth
                        authFlags.forEach(flag => {
                          if (flag === "doge_password_verified" && localStorage.getItem("doge_test_auth_type") === "pin") {
                            // Preserve password_verified for PIN-only auth
                            console.log("🔒 Preserving password_verified flag for PIN-only auth");
                          } else {
                            localStorage.removeItem(flag);
                          }
                        });
                        
                        // Set flag to indicate authentication is required
                        localStorage.setItem("doge_requires_auth", "true");
                        localStorage.setItem("doge_fresh_logout", "true");
                        
                        // Record logout timestamp for security check
                        localStorage.setItem("doge_last_logout_time", Date.now().toString());
                        
                        // Dispatch storage event to notify other components
                        window.dispatchEvent(
                          new StorageEvent("storage", {
                            key: "doge_logged_in",
                            newValue: "false",
                          })
                        );
                        
                        // Show toast notification
                        toast({
                          title: "Logged Out",
                          description: "You have been successfully logged out.",
                          variant: "default",
                        });
                      }}
                      className="text-red-500 focus:text-red-500 hover:text-red-600"
                    >
                      <LogOut className="mr-2 h-4 w-4 doge-glow-strong" />
                      Log Out
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuItem onClick={() => {
                      // Check if we're in test or demo mode before logging in
                      const isTestMode = localStorage.getItem("doge_test_mode") === "true";
                      const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
                      
                      // Trigger login by setting doge_logged_in to false which will
                      // cause the App component to show the login screen with proper auth flow
                      localStorage.setItem("doge_logged_in", "false");
                      
                      // If in test/demo mode, ensure we have proper security settings ready for login
                      if (isTestMode || isDemoMode) {
                        console.log(`Preparing login with test/demo mode - Test: ${isTestMode}, Demo: ${isDemoMode}`);
                        
                        // Get the preserved test auth type
                        const testAuthType = localStorage.getItem("doge_test_auth_type");
                        console.log(`Using preserved auth type for login: ${testAuthType}`);
                        
                        // Make sure the auth type is properly set
                        if (testAuthType) {
                          localStorage.setItem("doge_test_auth_type", testAuthType);
                          
                          // Get security settings if they exist
                          const securitySettings = localStorage.getItem("doge_security_settings");
                          const parsedSettings = securitySettings ? JSON.parse(securitySettings) : null;
                          
                          // Create or update security settings based on auth type
                          let updatedSettings: SecuritySettings = parsedSettings || {
                            passwordProtection: false,
                            pinProtection: false,
                            requireOnStartup: true,
                            autoLock: true,
                            inactivityTimeout: 15
                          };
                          
                          // Ensure proper security settings match the auth type
                          if (testAuthType === "password") {
                            updatedSettings.passwordProtection = true;
                            updatedSettings.pinProtection = false;
                            updatedSettings.password = "DOGECOIN"; // Test password
                            localStorage.setItem("doge_password_protection_enabled", "true");
                            localStorage.setItem("doge_pin_protection_enabled", "false");
                            // Set PIN as verified since we're testing password only
                            localStorage.setItem("doge_pin_verified", "true");
                          } else if (testAuthType === "pin") {
                            updatedSettings.passwordProtection = false;
                            updatedSettings.pinProtection = true;
                            updatedSettings.pin = "4269"; // Test PIN
                            localStorage.setItem("doge_password_protection_enabled", "false");
                            localStorage.setItem("doge_pin_protection_enabled", "true");
                            // Set password as verified since we're testing PIN only
                            localStorage.setItem("doge_password_verified", "true");
                          } else if (testAuthType === "two_factor") {
                            updatedSettings.passwordProtection = true;
                            updatedSettings.pinProtection = true;
                            updatedSettings.password = "DOGECOIN"; // Test password
                            updatedSettings.pin = "4269"; // Test PIN
                            localStorage.setItem("doge_password_protection_enabled", "true");
                            localStorage.setItem("doge_pin_protection_enabled", "true");
                          }
                          
                          // Set common security settings
                          updatedSettings.requireOnStartup = true;
                          updatedSettings.autoLock = true;
                          updatedSettings.inactivityTimeout = 15;
                          
                          // Update the security settings
                          localStorage.setItem("doge_security_settings", JSON.stringify(updatedSettings));
                          
                          // Make sure active auth tab is correct (this guides which screen appears first)
                          if (testAuthType === "password") {
                            localStorage.setItem("doge_active_auth_tab", "password");
                          } else if (testAuthType === "pin") {
                            localStorage.setItem("doge_active_auth_tab", "pin");
                          }
                          
                          console.log(`Security settings updated for auth type: ${testAuthType}`);
                        }
                        
                        // Ensure verification states are reset for proper auth flow
                        localStorage.removeItem("doge_password_verified");
                        localStorage.removeItem("doge_pin_verified");
                        localStorage.removeItem("doge_security_unlocked");
                      }
                      
                      window.dispatchEvent(
                        new StorageEvent("storage", {
                          key: "doge_logged_in",
                          newValue: "false",
                        })
                      );
                      
                      // Reload the page to ensure clean authentication state
                      setTimeout(() => {
                        window.location.reload();
                      }, 200);
                    }}>
                      <LogOut className="mr-2 h-4 w-4 doge-glow-strong" />
                      Log In
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/signup")}>
                      <User className="mr-2 h-4 w-4 doge-glow-strong" />
                      Create New Profile
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Wallet Button */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  title="Wallet Options" 
                  className="relative flex items-center h-8 w-8 sm:h-9 sm:w-9"
                  data-wallet-button="true"
                >
                  {/* Connection indicators with priority order:
                      1. Test/Demo mode (purple)
                      2. Active connection (green)
                      3. Cached wallet (yellow)
                  */}
                  
                  {/* Purple indicator for test/demo mode */}
                  {(localStorage.getItem("doge_test_mode") === "true" || 
                   localStorage.getItem("doge_demo_mode") === "true") && (
                    <div className="w-2 h-2 bg-purple-500 rounded-full absolute top-0 right-0" />
                  )}
                  
                  {/* Green indicator for active connection, yellow for cached - normal mode only */}
                  {(!localStorage.getItem("doge_test_mode") && !localStorage.getItem("doge_demo_mode")) && (
                    <>
                      {/* Combined indicator that responds to DOM updates for immediate feedback */}
                      <div 
                        id="wallet-indicator-main"
                        className={`w-2 h-2 rounded-full absolute top-0 right-0 wallet-indicator-dot ${
                          (isConnected || isConnectedFromMetaMask || localStorage.getItem('doge_metamask_connected') === 'true')
                            ? 'bg-green-500' 
                            : localStorage.getItem('doge_using_cached_address') === 'true'
                              ? 'bg-yellow-500'
                              : 'opacity-0' /* Hide when neither connected nor cached */
                        }`}
                        style={{
                          display: (
                            (isConnected || isConnectedFromMetaMask || localStorage.getItem('doge_metamask_connected') === 'true') ||
                            localStorage.getItem('doge_using_cached_address') === 'true'
                          ) ? 'block' : 'none'
                        }}
                        data-wallet-indicator="true"
                        data-connection-state={
                          (isConnected || isConnectedFromMetaMask || localStorage.getItem('doge_metamask_connected') === 'true')
                            ? 'connected' 
                            : localStorage.getItem('doge_using_cached_address') === 'true'
                              ? 'cached'
                              : 'disconnected'
                        }
                      />
                    </>
                  )}

                  <Wallet className="h-4 w-4 sm:h-5 sm:w-5 doge-glow-strong" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                {/* Single Connected Wallets Section - Always visible */}
                <div data-connected-wallet-section="true">
                  <DropdownMenuLabel className="flex items-center">
                    Connected Wallets
                    {/* Green indicator for active connection */}
                    {(isConnected || isConnectedFromMetaMask || localStorage.getItem('doge_metamask_connected') === 'true') && 
                      <div 
                        className="w-2 h-2 bg-green-500 rounded-full ml-2 inline-block wallet-indicator-dot"
                        data-wallet-indicator="true"
                        data-connection-state="connected"
                      ></div>
                    }
                    
                    {/* Yellow indicator for cached state */}
                    {!(isConnected || isConnectedFromMetaMask || localStorage.getItem('doge_metamask_connected') === 'true') && 
                      localStorage.getItem('doge_using_cached_address') === 'true' && 
                      <div 
                        className="w-2 h-2 bg-yellow-500 rounded-full ml-2 inline-block wallet-indicator-dot"
                        data-wallet-indicator="true"
                        data-connection-state="cached"
                      ></div>
                    }
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  
                  {/* Show wallet status based on connection state */}
                  {connectedAddress ? (
                    <DropdownMenuItem 
                      className="flex-col items-start p-3"
                      onClick={() => {
                        if (isConnected || isConnectedFromMetaMask || localStorage.getItem('doge_metamask_connected') === 'true') {
                          setDisconnectDialogOpen(true);
                        } else {
                          // Not actively connected, just show notice about cached state
                          toast({
                            title: "Cached Wallet",
                            description: "This wallet is currently in cached state. Reconnect to MetaMask for full functionality.",
                          });
                        }
                      }}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-medium">MetaMask Wallet</span>
                        <span className="text-xs text-green-500">
                          {(isConnected || isConnectedFromMetaMask || localStorage.getItem('doge_metamask_connected') === 'true') ? 
                            "(Click to disconnect)" : "(Cached)"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between w-full">
                        <span 
                          className="text-xs font-mono text-muted-foreground truncate max-w-[220px]" 
                          data-connected-address="true"
                        >
                          {connectedAddress}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(connectedAddress);
                            toast({
                              title: "Address Copied",
                              description: "Wallet address copied to clipboard",
                            });
                          }}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 doge-glow-strong">
                            <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                          </svg>
                        </Button>
                      </div>
                    </DropdownMenuItem>
                  ) : (
                    // No wallet connected - show a placeholder in Doge style
                    <DropdownMenuItem className="flex-col items-start p-3" data-disconnected-wallet-message="true">
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-medium">Such Wallet So Unconnected</span>
                      </div>
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs text-muted-foreground">
                          No wallet connection detected. Connect your Dogecoin wallet to start transferring funds and using DApps.
                        </span>
                      </div>
                    </DropdownMenuItem>
                  
                  )}
                  <DropdownMenuSeparator />
                </div>

                {/* Regular wallet list for normal mode */}
                {wallets.length > 0 && localStorage.getItem('doge_demo_mode') !== 'true' && (
                  <>
                    <DropdownMenuLabel>Saved Wallets</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {wallets.map((wallet) => (
                      <DropdownMenuItem
                        key={wallet.id}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <span className="truncate">{wallet.name}</span>
                          {currentWalletId === wallet.id && (
                            <ChevronRight className="h-4 w-4 doge-glow-strong" />
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRenameWallet(wallet.id, wallet.name);
                          }}
                        >
                          <Edit2 className="h-4 w-4 doge-glow-strong" />
                        </Button>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                  </>
                )}
                
                {/* Demo mode saved wallets */}
                {localStorage.getItem('doge_demo_mode') === 'true' && (
                  <>
                    <DropdownMenuLabel>Saved Wallets</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    
                    {/* Wallet 1 - Name Your Wallet */}
                    <DropdownMenuItem className="flex-col items-start p-3 bg-accent">
                      <div className="flex items-center justify-between w-full mb-1">
                        <div className="flex items-center">
                          <span className="font-medium">Name Your Wallet</span>
                          <ChevronRight className="h-4 w-4 ml-2 doge-glow-strong" />
                        </div>
                        <Badge variant="outline">
                          420.69 Ð
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-mono text-muted-foreground truncate max-w-[140px]">DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L</span>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText("DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L");
                              toast({
                                title: "Address Copied",
                                description: "Wallet address copied to clipboard",
                              });
                            }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                            </svg>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCurrentWalletName("Name Your Wallet");
                              setRenameOpen(true);
                            }}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </DropdownMenuItem>
                    
                    {/* Wallet 2 - My Wallet #2 */}
                    <DropdownMenuItem className="flex-col items-start p-3">
                      <div className="flex items-center justify-between w-full mb-1">
                        <div className="flex items-center">
                          <span className="font-medium">My Wallet #2</span>
                        </div>
                        <Badge variant="outline">
                          9283.42 Ð
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-mono text-muted-foreground truncate max-w-[140px]">D8Vdo55HkYRD7H1Sy7CVAaV9S9e1XZAdzx</span>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText("D8Vdo55HkYRD7H1Sy7CVAaV9S9e1XZAdzx");
                              toast({
                                title: "Address Copied",
                                description: "Wallet address copied to clipboard",
                              });
                            }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                            </svg>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCurrentWalletName("My Wallet #2");
                              setRenameOpen(true);
                            }}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </DropdownMenuItem>
                    
                    {/* Wallet 3 - DeezNuts */}
                    <DropdownMenuItem className="flex-col items-start p-3">
                      <div className="flex items-center justify-between w-full mb-1">
                        <div className="flex items-center">
                          <span className="font-medium">DeezNuts</span>
                        </div>
                        <Badge variant="outline">
                          42069.42 Ð
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-mono text-muted-foreground truncate max-w-[140px]">DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH</span>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText("DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH");
                              toast({
                                title: "Address Copied",
                                description: "Wallet address copied to clipboard",
                              });
                            }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                            </svg>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCurrentWalletName("DeezNuts");
                              setRenameOpen(true);
                            }}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                
                {/* Simulated connected wallet in demo mode */}
                {localStorage.getItem('doge_demo_mode') === 'true' && (
                  <>
                    <DropdownMenuLabel className="flex items-center">
                      Connected Wallets
                      <div className="w-2 h-2 bg-green-500 rounded-full ml-2"></div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="flex-col items-start p-3">
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-medium">DeezNuts</span>
                        <span className="text-xs text-green-500">(Connected with node)</span>
                      </div>
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-mono text-muted-foreground truncate max-w-[120px]">DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText("DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH");
                              toast({
                                title: "Address Copied",
                                description: "Wallet address copied to clipboard",
                              });
                            }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 doge-glow-strong">
                              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                            </svg>
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDisconnectNodeDialogOpen(true);
                          }}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 text-red-500">
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                          </svg>
                        </Button>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}

                <DropdownMenuItem onClick={() => navigate("/connect")}>
                  <Wallet className="mr-2 h-4 w-4 doge-glow-strong" />
                  Connect MetaMask Snap
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/connect-node")}>
                  <Wallet className="mr-2 h-4 w-4 doge-glow-strong" />
                  Connect With Node
                </DropdownMenuItem>
                
                {/* Only show Import/Create wallet options if a connection is established */}
                {(isConnected || localStorage.getItem("doge_metamask_connected") === "true" ||
                  localStorage.getItem("doge_test_mode") === "true" || 
                  localStorage.getItem("doge_demo_mode") === "true" || 
                  localStorage.getItem("doge_node_connected") === "true") && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate("/import")}>
                      <Upload className="mr-2 h-4 w-4 doge-glow-strong" />
                      Import Wallet
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => navigate("/create")}
                      disabled={wallets.length >= 9}
                    >
                      <Plus className="mr-2 h-4 w-4 doge-glow-strong" />
                      Create New Wallet
                      {wallets.length >= 9 && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (Max 9)
                        </span>
                      )}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            
            <NotificationIcon />
          </div>
        </nav>
      </div>

      {/* Disconnect MetaMask Dialog */}
      <Dialog open={disconnectDialogOpen} onOpenChange={setDisconnectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect MetaMask Wallet</DialogTitle>
            <DialogDescription>
              Are you sure you want to disconnect your MetaMask wallet?
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setDisconnectDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDisconnectWallet}
            >
              Disconnect
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rename Wallet Dialog */}
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Wallet</DialogTitle>
            <DialogDescription>
              Enter a new name for your wallet.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="walletName">Wallet Name</Label>
              <Input
                id="walletName"
                placeholder="My Wallet"
                value={currentWalletName}
                onChange={(e) => setCurrentWalletName(e.target.value)}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setRenameOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveWalletName}>
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Disconnect Node Wallet Dialog */}
      <Dialog open={disconnectNodeDialogOpen} onOpenChange={setDisconnectNodeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Node Wallet</DialogTitle>
            <DialogDescription>
              Are you sure you want to disconnect your wallet from the node?
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setDisconnectNodeDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => {
                // Handle disconnecting from node in demo mode
                setDisconnectNodeDialogOpen(false);
                toast({
                  title: "Success",
                  description: "Wallet disconnected from node successfully",
                });
              }}
            >
              Disconnect
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}