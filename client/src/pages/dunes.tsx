import { Card } from "@/components/ui/card";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Send, Plus, Upload } from "lucide-react";
import { snapService } from "@/lib/snap-service";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";


export default function Dunes() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [tokenForm, setTokenForm] = useState({
    ticker: "",
    amount: "",
    toAddress: "",
    maxSupply: "",
    limit: "",
    id: ""
  });

  const handleMintDune = async () => {
    setIsLoading(true);
    try {
      const txId = await snapService.mintDune(
        tokenForm.id,
        tokenForm.amount,
        tokenForm.toAddress
      );
      toast({
        title: "Success",
        description: `Dune minted! TX ID: ${txId}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to mint Dune",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDune = async () => {
    setIsLoading(true);
    try {
      const txId = await snapService.openDune({
        tick: tokenForm.ticker,
        symbol: tokenForm.ticker,
        limit: tokenForm.limit,
        divisibility: "0",
        cap: tokenForm.maxSupply,
        heightStart: "0",
        heightEnd: "0",
        offsetStart: "0",
        offsetEnd: "0",
        premine: "0",
        turbo: false,
        openMint: true
      });
      toast({
        title: "Success",
        description: `Dune opened! TX ID: ${txId}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to open Dune",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const tokens = [
    { name: "WHO•LET•THE•", amount: "$782.2K", value: "Đ150.00", change: "+1.00%" },
    { name: "DEPT•OF•GOVT", amount: "$427", value: "Đ4,300.00", change: "+3.45%" },
    { name: "PEPE•THE•FROG", amount: "$4.01K", value: "Đ1,200.56", change: "+7.05%" },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#FDF6E3]">
      <div className="flex-1 container p-4 space-y-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold">Đ4,164.29</h1>
          <p className="text-red-500">↓ Đ846.38</p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4">
          <Button variant="outline" className="w-full">
            <Send className="mr-2 h-4 w-4" />
            Send Dunes
          </Button>

          <Button variant="outline" className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            Deploy Dunes
          </Button>

          <Button variant="outline" className="w-full">
            <Upload className="mr-2 h-4 w-4" />
            Mint Dunes
          </Button>

          <Button variant="outline" className="w-full rounded-full">
            Swap Dunes
          </Button>
        </div>

        {/* DRC-20/Dunes Tabs */}
        <div className="flex space-x-4">
          <button 
            className="text-muted-foreground hover:text-primary"
            onClick={() => navigate("/drc20")}
          >
            DRC-20
          </button>
          <button className="text-primary font-medium">
            Dunes
          </button>
        </div>

        {/* Token List */}
        <div className="space-y-4">
          {tokens.map((token) => (
            <div key={token.name} className="flex items-center justify-between p-2">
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

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}