import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { ThemeToggle } from "./theme-toggle";
import { Wallet, Bell } from "lucide-react";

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
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/connect")}
              title="Connect Wallet"
            >
              <Wallet className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" title="Notifications">
              <Bell className="h-5 w-5" />
            </Button>
            <Button variant="outline" onClick={() => navigate("/create")}>
              Create Wallet
            </Button>
            <Button variant="outline" onClick={() => navigate("/import")}>
              Import Wallet
            </Button>
            <Button variant="outline" onClick={() => navigate("/inscriptions")}>
              Inscriptions
            </Button>
          </div>
        </nav>
      </div>
    </header>
  );
}