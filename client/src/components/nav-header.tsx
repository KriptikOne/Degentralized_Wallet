import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { ThemeToggle } from "./theme-toggle";
import { Plus, Upload, ChevronRight, Settings, Wallet, Edit2, LayoutTemplate } from "lucide-react";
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

export default function NavHeader() {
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
              <SiDogecoin className="h-5 w-5 sm:h-6 sm:w-6" />
              <span className="hidden sm:inline">Degentralized Wallet</span>
              <span className="sm:hidden">Degentralized Wallet</span>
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
                  {isConnected && (
                    <div className="w-2 h-2 bg-green-500 rounded-full absolute top-2 right-2" />
                  )}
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

                <DropdownMenuItem onClick={() => navigate("/connect")}>
                  <Wallet className="mr-2 h-4 w-4" />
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
    </header>
  );
}