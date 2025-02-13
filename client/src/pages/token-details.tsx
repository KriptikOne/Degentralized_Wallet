import { Button } from "@/components/ui/button";
import { Send, Plus, Upload, Bell, Settings } from "lucide-react";
import { useLocation } from "wouter";
import { TopNavigation, NavItem } from "@/components/ui/top-navigation";

export default function TokenDetails() {
  const [, navigate] = useLocation();

  // Customize navigation items
  const navigationItems: NavItem[] = [
    {
      icon: <Bell className="h-6 w-6" />,
      onClick: () => navigate("/notifications"),
      label: "Notifications"
    },
    {
      icon: <Settings className="h-6 w-6" />,
      onClick: () => navigate("/settings"),
      label: "Settings"
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#FDF6E3]">
      {/* Add TopNavigation component */}
      <TopNavigation items={navigationItems} className="bg-white/80" />

      <div className="container p-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold mb-1">Đ4,164.29</h1>
          <p className="text-red-500">↓ Đ846.38</p>
        </div>

        {/* Send DRC-20 Button */}
        <Button 
          variant="outline" 
          className="w-full mb-4 bg-white/80"
        >
          <Send className="mr-2 h-4 w-4" />
          Send DRC-20
        </Button>

        {/* Deploy and Mint Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button variant="outline" className="bg-white/80">
            <Plus className="mr-2 h-4 w-4" />
            Deploy DRC-20
          </Button>
          <Button variant="outline" className="bg-white/80">
            <Upload className="mr-2 h-4 w-4" />
            Mint DRC-20
          </Button>
        </div>

        {/* Swap Button */}
        <Button 
          variant="outline" 
          className="w-full mb-6 rounded-full bg-white/80"
        >
          Swap DRC-20
        </Button>

        {/* DRC-20/Dunes Text */}
        <div className="flex gap-2 mb-4 text-sm">
          <span className="text-primary font-medium">DRC-20</span>
          <span className="text-muted-foreground">Dunes</span>
        </div>

        {/* Token List */}
        <div>
          {[
            { name: "Dogecoin", amount: "150", price: "Đ150.00", change: "+1.00%" },
            { name: "DOGI", amount: "200", price: "Đ4,300.00", change: "+3.45%" },
            { name: "DOGX", amount: "4,506", price: "Đ1,200.56", change: "+7.05%" },
            { name: "PEPE", amount: "0", price: "Đ560.98", change: "+2.50%" }
          ].map((token) => (
            <div key={token.name} className="flex items-center justify-between p-4 border-b border-muted">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <img src="/dogecoin-logo.png" alt="Doge" className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-medium">{token.name}</h3>
                  <p className="text-sm text-muted-foreground">{token.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium">{token.price}</p>
                <p className="text-sm text-green-500">{token.change}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}