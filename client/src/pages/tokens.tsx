import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload } from "lucide-react";

export default function Tokens() {
  const [, navigate] = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-[#E8C98D]">
      <div className="container p-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold mb-1">Đ4,164.29</h1>
          <p className="text-red-500">↓ Đ846.38</p>
        </div>

        {/* Send DRC-20 Button */}
        <Button 
          variant="outline" 
          className="w-full mb-4 bg-[#D4B57D] hover:bg-[#C4A56D] border-[#B49A65]"
        >
          <Send className="mr-2 h-4 w-4" />
          Send DRC-20
        </Button>

        {/* Deploy and Mint Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button variant="outline" className="bg-[#D4B57D] hover:bg-[#C4A56D] border-[#B49A65]">
            <Plus className="mr-2 h-4 w-4" />
            Deploy DRC-20
          </Button>
          <Button variant="outline" className="bg-[#D4B57D] hover:bg-[#C4A56D] border-[#B49A65]">
            <Upload className="mr-2 h-4 w-4" />
            Mint DRC-20
          </Button>
        </div>

        {/* Swap Button */}
        <Button 
          variant="outline" 
          className="w-full mb-6 rounded-full bg-[#D4B57D] hover:bg-[#C4A56D] border-[#B49A65]"
        >
          Swap DRC-20
        </Button>

        {/* DRC-20/Dunes Text */}
        <div className="flex gap-2 mb-4">
          <span className="text-[#94743A] font-medium">DRC-20</span>
          <button 
            className="text-black hover:text-[#94743A] transition-colors"
            onClick={() => navigate("/dunes")}
          >
            Dunes
          </button>
        </div>

        {/* Token List */}
        <div>
          {[
            { name: "WHO•LET•THE•", amount: "$782.2K", price: "Đ150.00", change: "+1.00%" },
            { name: "DEPT•OF•GOVT", amount: "$427", price: "Đ4,300.00", change: "+3.45%" },
            { name: "PEPE•THE•FROG", amount: "$4.01K", price: "Đ1,200.56", change: "+7.05%" }
          ].map((token) => (
            <div key={token.name} className="flex items-center justify-between p-4 border-b border-[#B49A65]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-[#D4B57D] rounded-full flex items-center justify-center">
                  <SiDogecoin className="w-5 h-5 text-[#94743A]" />
                </div>
                <div>
                  <h3 className="font-medium text-black">{token.name}</h3>
                  <p className="text-sm text-[#94743A]/80">{token.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-[#94743A]">{token.price}</p>
                <p className="text-sm text-green-500">{token.change}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-[#B49A65] bg-[#E8C98D]">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2 text-[#94743A]"
            onClick={() => navigate("/")}
          >
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}