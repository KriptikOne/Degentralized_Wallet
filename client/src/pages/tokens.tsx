import { Card } from "@/components/ui/card";
import { SiDogecoin } from "react-icons/si";

export default function Tokens() {
  const tokens = [
    { name: "Dogecoin", symbol: "DOGE", amount: "150", value: "D150.00", change: "+1.00%" },
    { name: "DOGI", symbol: "DOGI", amount: "200", value: "D4,300.00", change: "+3.45%" },
    { name: "DOGX", symbol: "DOGX", amount: "4,506", value: "D1,200.56", change: "+7.05%" },
    { name: "PEPE", symbol: "PEPE", amount: "8,997", value: "D560.98", change: "+2.50%" }
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 container p-4 space-y-4 mb-16">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold">D4,164.29</h1>
          <p className="text-red-500">↓ D846.38</p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <button className="bg-muted rounded-lg py-3 text-center">Send</button>
          <button className="bg-muted rounded-lg py-3 text-center">Receive</button>
          <button className="bg-muted rounded-lg py-3 text-center">Trade</button>
        </div>

        <div className="flex space-x-4 border-b pb-2 mb-4">
          <button className="text-primary border-b-2 border-primary">Crypto</button>
          <button className="text-muted-foreground">Listings</button>
          <button className="text-muted-foreground">History</button>
        </div>

        <div className="space-y-4">
          {tokens.map((token) => (
            <div key={token.symbol} className="flex items-center justify-between p-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <SiDogecoin className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">{token.name}</h3>
                  <p className="text-sm text-muted-foreground">{token.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold">{token.value}</p>
                <p className="text-sm text-green-500">{token.change}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="grid grid-cols-5 gap-1 p-2">
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Wallet</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Collect</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Home</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Trade</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Discover</span>
          </button>
        </div>
      </div>
    </div>
  );
}