import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload, Home } from "lucide-react";
import { snapService } from "@/lib/snap-service";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function Tokens() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedToken, setSelectedToken] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [mintAmount, setMintAmount] = useState("");
  const [deployTicker, setDeployTicker] = useState("");
  const [deployMaxSupply, setDeployMaxSupply] = useState("");

  // Get DRC-20 balance
  const { data: balances, isLoading } = useQuery({
    queryKey: ['drc20-balance'],
    queryFn: async () => {
      try {
        // Updated to use getBalance instead of getDRC20Balance which doesn't exist
        return await snapService.getBalance(0);
      } catch (error) {
        console.error('Failed to fetch DRC-20 balance:', error);
        return null;
      }
    }
  });

  // Navigate to DRC20 page with deploy tab active
  const handleDeployDRC20 = () => {
    navigate("/drc20?tab=deploy");
  };

  // Navigate to DRC20 page with mint tab active
  const handleMintDRC20 = () => {
    navigate("/drc20?tab=mint");
  };

  // Navigate to send DRC20 page
  const handleSendDRC20 = () => {
    navigate("/drc20?action=send");
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3]/30">
      <div className="p-4 mb-16">
        {/* Balance Display - Removed clickable logo */}
        <div className="text-center mb-6 bg-[#F5DEB3]/50 p-4 rounded-lg">
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">
            {isLoading ? "Loading..." : `Đ${balances?.totalBalance || "0.00"}`}
          </h1>
          <p className="text-red-500 bg-red-500/10 inline-block px-2 py-1 rounded-md">↓ Đ846.38</p>
        </div>

        {/* Send DRC-20 Button */}
        <Button 
          variant="outline" 
          className="w-full mb-4 border-[#E6C388]"
          onClick={handleSendDRC20}
        >
          <Send className="mr-2 h-4 w-4" />
          Send DRC-20
        </Button>

        {/* Deploy and Mint Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button 
            variant="outline" 
            className="border-[#E6C388]"
            onClick={handleDeployDRC20}
          >
            <Plus className="mr-2 h-4 w-4" />
            Deploy DRC-20
          </Button>
          <Button 
            variant="outline" 
            className="border-[#E6C388]"
            onClick={handleMintDRC20}
          >
            <Upload className="mr-2 h-4 w-4" />
            Mint DRC-20
          </Button>
        </div>

        {/* Swap Button */}
        <Button 
          variant="outline" 
          className="w-full mb-4 rounded-full border-[#E6C388]"
        >
          Swap DRC-20
        </Button>

        {/* DRC-20/Dunes Navigation */}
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
            { name: "Dogecoin", amount: "150", price: "Đ150.00", change: "-1.00%" },
            { name: "DOGI", amount: "200", price: "Đ4,300.00", change: "+3.45%" },
            { name: "DOGX", amount: "4,506", price: "Đ1,200.56", change: "-7.05%" },
            { name: "PEPE", amount: "0", price: "Đ560.98", change: "+2.50%" }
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
                <p className={`text-sm ${
                  token.change.startsWith('+') 
                    ? 'text-green-500 bg-green-500/10' 
                    : 'text-red-500 bg-red-500/10'
                } px-2 py-1 rounded-md`}>
                  {token.change}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <Home className="h-5 w-5 mb-1" />
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}