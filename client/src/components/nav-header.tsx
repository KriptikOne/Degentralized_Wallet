import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { ThemeToggle } from "./theme-toggle";
import { Wallet, Bell, Plus, Upload } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function NavHeader() {
  const [, navigate] = useLocation();

  return (
    <header className="border-b dark:border-gray-800">
      <div className="container mx-auto px-4 py-4">
        <nav className="flex items-center justify-between">
          <Button
            variant="ghost"
            className="flex items-center gap-2 text-xl font-bold text-primary p-0 hover:bg-transparent"
            onClick={() => navigate("/")}
          >
            <SiDogecoin className="h-6 w-6" />
            <span>DogeWallet</span>
          </Button>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" title="Wallet Options">
                  <Wallet className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => navigate("/connect")}>
                  <Wallet className="mr-2 h-4 w-4" />
                  Connect MetaMask Snap
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/import")}>
                  <Upload className="mr-2 h-4 w-4" />
                  Import Wallet
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/create")}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Wallet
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