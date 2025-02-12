import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { ThemeToggle } from "./theme-toggle";
import { Wallet, Bell, Plus, Upload, ChevronRight, Settings, Home } from "lucide-react";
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

export default function NavHeader() {
  const [, navigate] = useLocation();
  const [wallets, setWallets] = useState<SecureWallet[]>([]);
  const [currentWalletId, setCurrentWalletId] = useState<number | null>(null);

  useEffect(() => {
    const loadWallets = () => {
      setWallets(secureStorage.getWallets());
      setCurrentWalletId(secureStorage.getCurrentWallet());
    };

    loadWallets();
    window.addEventListener('storage', loadWallets);
    return () => window.removeEventListener('storage', loadWallets);
  }, []);

  const handleSwitchWallet = (walletId: number) => {
    secureStorage.setCurrentWallet(walletId);
    setCurrentWalletId(walletId);
  };

  return (
    <header className="border-b dark:border-gray-800">
      <div className="container mx-auto px-4 py-4">
        <nav className="flex items-center">
          {/* Left side - Theme Toggle, Home, and Settings */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate("/")}
              title="Home"
            >
              <Home className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate("/settings")}
              title="Settings"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>

          {/* Center - Logo and Name */}
          <div className="flex-1 flex justify-center">
            <Button
              variant="ghost"
              className="flex items-center gap-2 text-xl font-bold text-primary p-0 hover:bg-transparent"
              onClick={() => navigate("/")}
            >
              <SiDogecoin className="h-6 w-6" />
              <span>DogeWallet</span>
            </Button>
          </div>

          {/* Right side - Wallet and Notifications */}
          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" title="Wallet Options">
                  <Wallet className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-[#F5DEB3] border-[#E6C388]">
                {wallets.length > 0 && (
                  <>
                    <DropdownMenuLabel>Connected Wallets</DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-[#E6C388]" />
                    {wallets.map((wallet) => (
                      <DropdownMenuItem
                        key={wallet.id}
                        onClick={() => handleSwitchWallet(wallet.id)}
                        className="flex items-center justify-between hover:bg-[#E6C388] focus:bg-[#E6C388]"
                      >
                        <span className="truncate flex-1">{wallet.name}</span>
                        {currentWalletId === wallet.id && (
                          <ChevronRight className="h-4 w-4 ml-2" />
                        )}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator className="bg-[#E6C388]" />
                  </>
                )}

                <DropdownMenuItem 
                  onClick={() => navigate("/connect")}
                  className="hover:bg-[#E6C388] focus:bg-[#E6C388]"
                >
                  <Wallet className="mr-2 h-4 w-4" />
                  Connect MetaMask Snap
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => navigate("/import")}
                  className="hover:bg-[#E6C388] focus:bg-[#E6C388]"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Import Wallet
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => navigate("/create")}
                  disabled={wallets.length >= 9}
                  className="hover:bg-[#E6C388] focus:bg-[#E6C388]"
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
            <Button variant="ghost" size="icon" title="Notifications">
              <Bell className="h-5 w-5" />
            </Button>
          </div>
        </nav>
      </div>
    </header>
  );
}