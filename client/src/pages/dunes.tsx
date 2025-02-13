import { Button } from "@/components/ui/button";
import { Send, Plus, Upload, Rocket } from "lucide-react";
import { useLocation } from "wouter";
import { snapService } from "@/lib/snap-service";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export default function Dunes() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedDune, setSelectedDune] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [mintAmount, setMintAmount] = useState("");

  // Deploy Dune state
  const [deployParams, setDeployParams] = useState({
    tick: "",
    symbol: "",
    limit: "",
    divisibility: "8",
    cap: "",
    heightStart: "0",
    heightEnd: "0",
    offsetStart: "0",
    offsetEnd: "0",
    premine: "0",
    turbo: false,
    openMint: true
  });

  // Get Dune balances
  const { data: duneBalances, isLoading } = useQuery({
    queryKey: ['dune-balances'],
    queryFn: async () => {
      try {
        return await snapService.getDuneBalancesForAccount(0);
      } catch (error) {
        console.error('Failed to fetch Dune balances:', error);
        return null;
      }
    }
  });

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3]/30">
      <div className="p-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-6 bg-[#F5DEB3]/50 p-4 rounded-lg">
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">
            {isLoading ? "Loading..." : `Đ${duneBalances?.totalBalance || "0.00"}`}
          </h1>
          <p className="text-red-500 bg-red-500/10 inline-block px-2 py-1 rounded-md">↓ Đ846.38</p>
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

        {/* Deploy Button */}
        <Button variant="outline" className="w-full mb-4 border-[#E6C388]">
          <Rocket className="mr-2 h-4 w-4" />
          Deploy Dunes
        </Button>

        {/* Swap Button */}
        <Button 
          variant="outline" 
          className="w-full mb-4 rounded-full border-[#E6C388]"
        >
          Swap Dunes
        </Button>

        {/* DRC-20/Dunes Navigation */}
        <div className="flex gap-2 mb-4">
          <button 
            className="text-black hover:text-primary transition-colors"
            onClick={() => navigate("/tokens")}
          >
            DRC-20
          </button>
          <span className="text-amber-600 font-medium">Dunes</span>
        </div>

        {/* Dunes List */}
        <div className="bg-[#F5DEB3]/50 rounded-lg">
          <div className="flex items-center justify-between p-4 border-b border-[#E6C388]">
            <div className="flex items-center gap-3">
              <div>
                <h3 className="font-medium text-black">DuneCoin</h3>
                <p className="text-sm text-black">500</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-medium text-black">Đ250.00</p>
              <p className="text-red-500 bg-red-500/10 px-2 py-1 rounded-md">-2.50%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}