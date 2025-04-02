import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import { Plus, Upload, ChevronRight, Settings, Wallet, Edit2, LayoutTemplate, LogOut, User, Trash2 } from "lucide-react";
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
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";
import { NotificationIcon } from "./NotificationIcon";
import { useNotifications } from "@/lib/notifications-context";
import { ConnectionSourceDialog } from "./ConnectionSourceDialog";

interface NavHeaderProps {
  setShowGuide?: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function NavHeader({ setShowGuide }: NavHeaderProps) {
  const [, navigate] = useLocation();
  const [wallets, setWallets] = useState<SecureWallet[]>([]);
  const [currentWalletId, setCurrentWalletId] = useState<number | null>(null);
  const metamaskSnap = useMetaMaskSnap();
  const [isConnected, setIsConnected] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [currentWalletName, setCurrentWalletName] = useState("");
  const [selectedWallet, setSelectedWallet] = useState<number | null>(null);
  const { toast } = useToast();
  const [connectedAddress, setConnectedAddress] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [disconnectDialogOpen, setDisconnectDialogOpen] = useState(false);
  const [connectionSourceDialogOpen, setConnectionSourceDialogOpen] = useState(false);
  const { notifications } = useNotifications();
  const hasPendingTransactions = notifications.some(n => n.status === 'pending');

  // Load wallets from storage
  useEffect(() => {
    const loadWallets = () => {
      setWallets(secureStorage.getWallets());
      setCurrentWalletId(secureStorage.getCurrentWallet());
    };

    loadWallets();
    window.addEventListener('storage', loadWallets);
    return () => window.removeEventListener('storage', loadWallets);
  }, []);

  // Check connection status regularly and when dropdown is opened
  useEffect(() => {
    // Always check on render to ensure we have accurate connection status
    metamaskSnap.checkStatus().then((status) => {
      setIsConnected(status.isConnected);
      
      // If connected, fetch the address as well
      if (status.isConnected) {
        snapService.getAddress().then(address => {
          setConnectedAddress(address);
        }).catch(error => {
          console.error('Error fetching connected address on initial load:', error);
        });
      }
    });
    
    // Check when dropdown is opened for real-time status
    if (isDropdownOpen) {
      metamaskSnap.checkStatus().then((status) => {
        setIsConnected(status.isConnected);
      });
    }
    
    // Set up a regular check every 30 seconds to keep connection status updated
    const intervalId = setInterval(() => {
      metamaskSnap.checkStatus().then((status) => {
        setIsConnected(status.isConnected);
      });
    }, 30000);
    
    return () => clearInterval(intervalId);
  }, [isDropdownOpen, metamaskSnap]);
  
  // Update connected address state when connection status changes
  useEffect(() => {
    if (!isConnected) {
      setConnectedAddress(null);
    }
  }, [isConnected]);
  
  // Check if we should show the connection source dialog on startup
  useEffect(() => {
    // Only show the dialog if both node and snap caches exist
    const hasNodeCache = localStorage.getItem('doge_node_cache') === 'true';
    const hasSnapCache = localStorage.getItem('doge_snap_cache') === 'true';
    
    // If both cache types exist and we're not currently connected, show the dialog
    if (hasNodeCache && hasSnapCache && !isConnected) {
      setConnectionSourceDialogOpen(true);
    }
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
      // First check the status, then disconnect
      await metamaskSnap.checkStatus();
      await metamaskSnap.disconnectSnap();
      setDisconnectDialogOpen(false);
      setConnectedAddress(null);
      setIsConnected(false);
      toast({
        title: "Success",
        description: "Wallet disconnected successfully",
      });
      
      // Navigate to the connect page with details=true to show the cached address view
      // This ensures consistent behavior with the red disconnect button
      navigate("/connect?details=true");
    } catch (error) {
      console.error("Disconnect error:", error);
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
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  title="Settings"
                  className="h-8 w-8 sm:h-9 sm:w-9"
                >
                  <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => navigate("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/loading-demo")}>
                  <LayoutTemplate className="mr-2 h-4 w-4" />
                  Loading Demo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
                alt="DogeWallet Logo" 
                className="h-7 w-7 sm:h-8 sm:w-8" 
              />
              <span className="hidden sm:inline">DogeWallet</span>
              <span className="sm:hidden">DogeWallet</span>
            </Button>
          </div>

          {/* Right side - Wallet and Notifications */}
          <div className="flex items-center gap-1 sm:gap-4">
            <DropdownMenu onOpenChange={setIsDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  title="Wallet Options" 
                  className="relative flex items-center h-8 w-8 sm:h-9 sm:w-9"
                >
                  {/* Connection status indicator with multiple modes */}
                  <div className={`w-2 h-2 rounded-full absolute top-2 right-2 ${
                    // Demo and test modes - purple indicator
                    localStorage.getItem('doge_demo_mode') === 'true' || localStorage.getItem('doge_wallet_connection') === 'demo' || 
                    localStorage.getItem('doge_test_mode') === 'true' || localStorage.getItem('doge_wallet_connection') === 'test'
                      ? 'bg-purple-500' 
                    // Has pending transactions - yellow indicator
                    : hasPendingTransactions 
                      ? 'bg-yellow-400'
                    // Connected via metamask directly - green indicator  
                    : isConnected && localStorage.getItem('doge_metamask_direct') === 'true' 
                      ? 'bg-green-500'
                    // Previously connected - blue indicator  
                    : isConnected || localStorage.getItem('doge_wallet_connection') === 'restored'
                      ? 'bg-blue-500'
                    // Default - no indicator (transparent)  
                    : 'bg-transparent'
                  }`} />
                  
                  <Wallet className="h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72" onCloseAutoFocus={(e) => {
                  // This prevents the auto focus when closing
                  e.preventDefault();
                }}>
                {isConnected && connectedAddress && (
                  <>
                    <DropdownMenuLabel>Connected MetaMask Wallet</DropdownMenuLabel>
                    <DropdownMenuItem 
                      className="flex items-center justify-between cursor-pointer"
                      onClick={() => setDisconnectDialogOpen(true)}
                    >
                      <span className="font-mono text-sm truncate">{connectedAddress}</span>
                      <span className="text-sm text-muted-foreground">(Click to disconnect)</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}

                {wallets.length > 0 && (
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
                            <ChevronRight className="h-4 w-4" />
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
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                  </>
                )}

                <DropdownMenuItem 
                  onClick={() => {
                    // Always navigate to the connect page with the ?details=true parameter to ensure
                    // we always show the detailed view with balance and address info
                    navigate("/connect?details=true");
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 35 33" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-2">
                    <path d="M32.9582 1L19.8241 10.7183L22.2667 5.09833L32.9582 1Z" fill="#E17726" stroke="#E17726" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M2.65881 1L15.6674 10.809L13.3471 5.09833L2.65881 1Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M28.2021 23.5091L24.7046 28.795L32.223 30.8167L34.3612 23.6283L28.2021 23.5091Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M1.25946 23.6283L3.38612 30.8167L10.8934 28.795L7.40737 23.5091L1.25946 23.6283Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10.4704 14.5149L8.39037 17.6092L15.82 17.9283L15.5663 9.96582L10.4704 14.5149Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M25.1411 14.5149L19.9766 9.87332L19.8241 17.9283L27.2426 17.6092L25.1411 14.5149Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10.8935 28.795L15.3758 26.6367L11.4889 23.6733L10.8935 28.795Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M20.2148 26.6367L24.7047 28.795L24.0983 23.6733L20.2148 26.6367Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M24.7047 28.7949L20.2148 26.6366L20.5813 29.4833L20.5501 30.7249L24.7047 28.7949Z" fill="#D5BFB2" stroke="#D5BFB2" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10.8936 28.7949L15.0482 30.7249L15.0294 29.4833L15.3759 26.6366L10.8936 28.7949Z" fill="#D5BFB2" stroke="#D5BFB2" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M19.8241 17.9283L20.2148 10.3991L22.2667 5.09833H13.3471L15.3758 10.3991L15.8201 17.9283L15.9527 20.3749L15.964 26.1874H19.6265L19.6452 20.3749L19.8241 17.9283Z" fill="#F5841F" stroke="#F5841F" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Connect MetaMask Snap
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/import")}>
                  <Upload className="mr-2 h-4 w-4" />
                  Import Wallet
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => navigate("/create")}
                  disabled={wallets.length >= 9}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Wallet
                  {wallets.length >= 9 && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      (Max 9)
                    </span>
                  )}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <NotificationIcon />
            
            {/* AI Assistant Button */}
            {setShowGuide && (
              <Button
                variant="ghost"
                size="icon"
                title="DogeSeekAI Assistant"
                className="h-8 w-8 sm:h-9 sm:w-9"
                onClick={() => setShowGuide(true)}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="ml-0.5">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
              </Button>
            )}
            
            {/* User profile and logout dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  title="User Profile" 
                  className="h-8 w-8 sm:h-9 sm:w-9 relative"
                >
                  {/* Only show green indicator if user actually has a profile and is logged in,
                      not just when clicking "Continue to App" in live mode */}
                  {localStorage.getItem("doge_logged_in") === "true" && 
                   (localStorage.getItem("doge_test_mode") === "true" || 
                    localStorage.getItem("doge_demo_mode") === "true" || 
                    (localStorage.getItem("doge_current_user") !== null && 
                     localStorage.getItem("doge_current_user") !== "null")) && (
                    <div className="w-2 h-2 bg-green-500 rounded-full absolute top-2 right-2" />
                  )}
                  <User className="h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {localStorage.getItem("doge_logged_in") === "true" ? (
                  <>
                    <DropdownMenuLabel>User Account</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => navigate("/profile")}>
                      <User className="mr-2 h-4 w-4" />
                      View Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/settings/profile")}>
                      <Edit2 className="mr-2 h-4 w-4" />
                      Edit Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/signup")}>
                      <User className="mr-2 h-4 w-4" />
                      Create New Profile
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={() => {
                        // Check if we're in test or demo mode
                        const isTestMode = localStorage.getItem("doge_test_mode") === "true";
                        const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";

                        // Capture the current user data and credentials before logout
                        const currentUser = localStorage.getItem("doge_current_user");
                        const username = localStorage.getItem("doge_username");
                        const passwordHash = localStorage.getItem("doge_password_hash");
                        const pin = localStorage.getItem("doge_pin");
                        const securitySettings = localStorage.getItem("doge_security_settings");

                        // Use the enhanced logout functionality if available
                        if (typeof (window as any).performLogout === 'function') {
                          console.log("🔒 Using enhanced logout functionality");
                          // Don't redirect, but do preserve test mode if applicable
                          (window as any).performLogout(undefined, isTestMode || isDemoMode);
                        } 
                        // Fallback to our own implementation for consistency
                        else {
                          // Import the enhanced logout module
                          import('../enhanced-logout').then(module => {
                            console.log("🔒 Dynamically imported enhanced logout functionality");
                            module.performLogout(undefined, isTestMode || isDemoMode);
                          }).catch(error => {
                            console.error("❌ Error importing enhanced logout module:", error);
                            // Fallback to legacy logout implementation
                            legacyLogout();
                          });
                        }
                        
                        // Legacy logout implementation (used as fallback only)
                        function legacyLogout() {
                          console.log("⚠️ Using legacy logout implementation");
                        
                          // Log the user out regardless of mode
                          localStorage.setItem("doge_logged_in", "false");
                          localStorage.setItem("doge_security_unlocked", "false");
                          
                          // Reset verification status while preserving credentials
                          localStorage.removeItem("doge_password_verified");
                          localStorage.removeItem("doge_pin_verified");
                          localStorage.removeItem("doge_password_manually_entered");
                          localStorage.removeItem("doge_pin_manually_entered");
                          localStorage.setItem("doge_requires_auth", "true");
                          
                          // Always preserve all user credentials and security settings
                          // This ensures users can log back in with their credentials
                          if (username) localStorage.setItem("doge_username", username);
                          if (passwordHash) localStorage.setItem("doge_password_hash", passwordHash);
                          if (pin) localStorage.setItem("doge_pin", pin);
                          if (securitySettings) localStorage.setItem("doge_security_settings", securitySettings);
                          
                          // Additional handling for test/demo mode
                          if (isTestMode || isDemoMode) {
                            // Save the current test/demo specific settings
                            const testAuthType = localStorage.getItem("doge_test_auth_type");
                            
                            // Make sure we have consistent test user credentials
                            localStorage.setItem("doge_username", "DeezNuts");
                            
                            // Save the test auth type to ensure it's preserved during logout
                            if (testAuthType) {
                              localStorage.setItem("doge_test_auth_type", testAuthType);
                              
                              // Interface definition for security settings
                              interface SecuritySettings {
                                passwordProtection: boolean;
                                pinProtection: boolean;
                                password?: string;
                                pin?: string;
                                requireOnStartup: boolean;
                                autoLock: boolean;
                                inactivityTimeout: number;
                              }
                              
                              // Create or update security settings based on auth type
                              let securitySettings: SecuritySettings = {
                                passwordProtection: false,
                                pinProtection: false,
                                requireOnStartup: true,
                                autoLock: true,
                                inactivityTimeout: 15
                              };
                              
                              try {
                                // Attempt to parse existing settings
                                const existingSettings = localStorage.getItem("doge_security_settings");
                                if (existingSettings) {
                                  securitySettings = {
                                    ...securitySettings,
                                    ...JSON.parse(existingSettings)
                                  };
                                }
                              } catch (e) {
                                console.error("Failed to parse security settings:", e);
                                // Keep the default settings object if parsing fails
                              }
                              
                              // Update security settings based on auth type
                              if (testAuthType === "password") {
                                securitySettings.passwordProtection = true;
                                securitySettings.pinProtection = false;
                                securitySettings.password = "DOGECOIN";
                                localStorage.setItem("doge_active_auth_tab", "password");
                              } else if (testAuthType === "pin") {
                                securitySettings.passwordProtection = false;
                                securitySettings.pinProtection = true;
                                securitySettings.pin = "4269";
                                localStorage.setItem("doge_active_auth_tab", "pin");
                              } else if (testAuthType === "two_factor") {
                                securitySettings.passwordProtection = true;
                                securitySettings.pinProtection = true;
                                securitySettings.password = "DOGECOIN";
                                securitySettings.pin = "4269";
                                
                                // Default to password tab first for two-factor
                                localStorage.setItem("doge_active_auth_tab", "password");
                              }
                              
                              // Make sure common settings are present
                              securitySettings.requireOnStartup = true;
                              securitySettings.autoLock = true;
                              securitySettings.inactivityTimeout = 15;
                              
                              // Update settings
                              localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
                              console.log(`Updated security settings during logout for auth type: ${testAuthType}`);
                            }
                            
                            // In test/demo mode, log that we're preserving special settings
                            console.log(`Preserving test/demo mode settings during logout - Auth type: ${testAuthType}`);
                          } else {
                            console.log("Preserving user credentials during logout for later login");
                          }
                        }
                        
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
                      <LogOut className="mr-2 h-4 w-4" />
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
                          
                          // Define the security settings type 
                          interface SecuritySettings {
                            passwordProtection: boolean;
                            pinProtection: boolean;
                            password?: string;
                            pin?: string;
                            requireOnStartup: boolean;
                            autoLock: boolean;
                            inactivityTimeout: number;
                          }
                          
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
                      <LogOut className="mr-2 h-4 w-4" />
                      Log In
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/signup")}>
                      <User className="mr-2 h-4 w-4" />
                      Create New Profile
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </nav>
      </div>

      {/* Disconnect Confirmation Dialog */}
      <Dialog open={disconnectDialogOpen} onOpenChange={setDisconnectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Wallet</DialogTitle>
            <DialogDescription>
              Are you sure you want to disconnect your MetaMask wallet?
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDisconnectDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDisconnectWallet}>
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
              Enter a new name for your wallet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="walletName">Wallet Name</Label>
              <Input
                id="walletName"
                value={currentWalletName}
                onChange={(e) => setCurrentWalletName(e.target.value)}
                placeholder="Enter wallet name"
              />
            </div>
            <div className="flex justify-end gap-2">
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

      {/* Connection Source Dialog */}
      <ConnectionSourceDialog 
        isOpen={connectionSourceDialogOpen}
        onOpenChange={setConnectionSourceDialogOpen}
        onSelectSource={(source) => {
          switch(source) {
            case 'node':
              // Use Node cached data
              localStorage.setItem('doge_connection_source', 'node');
              localStorage.setItem('doge_metamask_direct', 'false');
              // Set connected state with cached data
              setIsConnected(true);
              // Try to get cached address
              const cachedNodeAddress = localStorage.getItem('doge_node_address');
              if (cachedNodeAddress) {
                setConnectedAddress(cachedNodeAddress);
              }
              break;
            case 'snap':
              // Use Snap cached data
              localStorage.setItem('doge_connection_source', 'snap');
              localStorage.setItem('doge_metamask_direct', 'false');
              // Set connected state with cached data
              setIsConnected(true);
              // Try to get cached address
              const cachedSnapAddress = localStorage.getItem('doge_snap_address');
              if (cachedSnapAddress) {
                setConnectedAddress(cachedSnapAddress);
              }
              break;
            case 'reconnect':
              // Navigate to connect page for fresh connection
              navigate("/connect");
              break;
          }
        }}
      />
    </header>
  );
}