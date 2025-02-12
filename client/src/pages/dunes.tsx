import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload, Rocket, Home } from "lucide-react";

export default function Dunes() {
  const [, navigate] = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3]/30">
      <div className="p-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-6 bg-[#F5DEB3]/50 p-4 rounded-lg">
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">Đ4,164.29</h1>
          <p className="text-red-500">↓ Đ846.38</p>
        </div>

        {/* Send and Mint Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button variant="outline" className="border-[#E6C388]">
            <Send className="mr-2 h-4 w-4" />
            Send Dunes
          </Button>
          <Button variant="outline" className="border-[#E6C388]">
            <Upload className="mr-2 h-4 w-4" />
            Mint Dunes
          </Button>
        </div>

        {/* Deploy and Swap Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Button variant="outline" className="border-[#E6C388]">
            <Rocket className="mr-2 h-4 w-4" />
            Deploy Dunes
          </Button>
          <Button variant="outline" className="border-[#E6C388] rounded-full">
            Swap Dunes
          </Button>
        </div>

        {/* DRC-20/Dunes Text */}
        <div className="flex gap-2 mb-4">
          <button 
            className="text-black hover:text-primary transition-colors"
            onClick={() => navigate("/tokens")}
          >
            DRC-20
          </button>
          <span className="text-primary font-medium">Dunes</span>
        </div>

        {/* Token List */}
        <div className="bg-[#F5DEB3]/50 rounded-lg">
          {[
            { name: "WHO•LET•THE•", amount: "Đ782.2K", price: "Đ150.00", change: "+1.00%" },
            { name: "DEPT•OF•GOVT", amount: "Đ427", price: "Đ4,300.00", change: "+3.45%" },
            { name: "PEPE•THE•FROG", amount: "Đ4.01K", price: "Đ1,200.56", change: "+7.05%" }
          ].map((token) => (
            <div key={token.name} className="flex items-center justify-between p-4 border-b border-[#E6C388]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center">
                  <SiDogecoin className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium text-black">{token.name}</h3>
                  <p className="text-sm text-black">{token.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-black">{token.price}</p>
                <div className={`px-3 py-1 rounded-full ${
                  token.change.startsWith('+') ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                }`}>
                  {token.change}
                </div>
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
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <Home className="h-5 w-5 mb-1" />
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