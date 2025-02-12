import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload } from "lucide-react";

export default function Tokens() {
  const [, navigate] = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3]/30">
      <div className="p-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-6 bg-[#F5DEB3]/50 p-4 rounded-lg">
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">Đ4,164.29</h1>
          <p className="text-red-500">↓ Đ846.38</p>
        </div>

        {/* Send DRC-20 Button */}
        <Button 
          variant="outline" 
          className="w-full mb-4 border-[#E6C388]"
        >
          <Send className="mr-2 h-4 w-4" />
          Send DRC-20
        </Button>

        {/* Deploy and Mint Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button variant="outline" className="border-[#E6C388]">
            <Plus className="mr-2 h-4 w-4" />
            Deploy DRC-20
          </Button>
          <Button variant="outline" className="border-[#E6C388]">
            <Upload className="mr-2 h-4 w-4" />
            Mint DRC-20
          </Button>
        </div>

        {/* Swap Button */}
        <Button 
          variant="outline" 
          className="w-full mb-6 rounded-full border-[#E6C388]"
        >
          Swap DRC-20
        </Button>

        {/* DRC-20/Dunes Text */}
        <div className="flex gap-2 mb-4">
          <span className="text-primary font-medium">DRC-20</span>
          <button 
            className="text-black hover:text-primary transition-colors"
            onClick={() => navigate("/dunes")}
          >
            Dunes
          </button>
        </div>

        {/* Token List */}
        <div className="bg-[#F5DEB3]/50 rounded-lg">
          {[
            { name: "Dogecoin", amount: "Đ150", price: "Đ150.00", change: "+1.00%" },
            { name: "DOGI", amount: "Đ200", price: "Đ4,300.00", change: "+3.45%" },
            { name: "DOGX", amount: "Đ4,506", price: "Đ1,200.56", change: "+7.05%" },
            { name: "PEPE", amount: "Đ0", price: "Đ560.98", change: "+2.50%" }
          ].map((token) => (
            <div key={token.name} className="flex items-center justify-between p-4 border-b border-[#E6C388]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center">
                  <SiDogecoin className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium text-black dark:text-white">{token.name}</h3>
                  <p className="text-sm text-black dark:text-white">{token.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-black dark:text-white">{token.price}</p>
                <p className="text-sm text-green-500">{token.change}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}