import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload, Home } from "lucide-react";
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
        return await snapService.getDRC20Balance({ addressIndex: 0 });
      } catch (error) {
        console.error('Failed to fetch DRC-20 balance:', error);
        return null;
      }
    }
  });

  // Send DRC-20 mutation
  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!selectedToken || !sendAmount || !recipientAddress) return;
      return await snapService.sendDRC20(selectedToken, recipientAddress, sendAmount);
    },
    onSuccess: () => {
      toast({ title: "DRC-20 tokens sent successfully" });
      setSelectedToken("");
      setSendAmount("");
      setRecipientAddress("");
    },
    onError: (error) => {
      toast({ 
        title: "Failed to send DRC-20 tokens",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  });

  // Mint DRC-20 mutation
  const mintMutation = useMutation({
    mutationFn: async () => {
      if (!selectedToken || !mintAmount) return;
      return await snapService.mintDRC20(selectedToken, mintAmount);
    },
    onSuccess: () => {
      toast({ title: "DRC-20 tokens minted successfully" });
      setSelectedToken("");
      setMintAmount("");
    },
    onError: (error) => {
      toast({ 
        title: "Failed to mint DRC-20 tokens",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  });

  // Deploy DRC-20 mutation
  const deployMutation = useMutation({
    mutationFn: async () => {
      if (!deployTicker || !deployMaxSupply) return;
      return await snapService.deployDRC20({
        addressIndex: 0,
        ticker: deployTicker,
        maxSupply: deployMaxSupply,
        lim: "1000", // Default limit per mint
        decimals: "8"  // Default decimals
      });
    },
    onSuccess: () => {
      toast({ title: "DRC-20 token deployed successfully" });
      setDeployTicker("");
      setDeployMaxSupply("");
    },
    onError: (error) => {
      toast({ 
        title: "Failed to deploy DRC-20 token",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  });

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3]/30">
      <div className="p-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-6 bg-[#F5DEB3]/50 p-4 rounded-lg">
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">
            {isLoading ? "Loading..." : `Đ${balances?.totalBalance || "0.00"}`}
          </h1>
        </div>

        {/* Send DRC-20 Dialog */}
        <Dialog>
          <DialogTrigger asChild>
            <Button 
              variant="outline" 
              className="w-full mb-4 border-[#E6C388]"
            >
              <Send className="mr-2 h-4 w-4" />
              Send DRC-20
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send DRC-20 Tokens</DialogTitle>
              <DialogDescription>
                Enter the details to send DRC-20 tokens
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Token Ticker</Label>
                <Input
                  value={selectedToken}
                  onChange={(e) => setSelectedToken(e.target.value)}
                  placeholder="Enter token ticker"
                />
              </div>
              <div>
                <Label>Amount</Label>
                <Input
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  placeholder="Enter amount to send"
                  type="number"
                />
              </div>
              <div>
                <Label>Recipient Address</Label>
                <Input
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  placeholder="Enter recipient's address"
                />
              </div>
              <Button 
                onClick={() => sendMutation.mutate()}
                disabled={sendMutation.isPending}
                className="w-full"
              >
                {sendMutation.isPending ? "Sending..." : "Send"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Deploy and Mint Buttons with Dialogs */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Deploy Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-[#E6C388]">
                <Plus className="mr-2 h-4 w-4" />
                Deploy DRC-20
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Deploy New DRC-20 Token</DialogTitle>
                <DialogDescription>
                  Enter the details for your new token
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Token Ticker</Label>
                  <Input
                    value={deployTicker}
                    onChange={(e) => setDeployTicker(e.target.value)}
                    placeholder="Enter token ticker"
                  />
                </div>
                <div>
                  <Label>Maximum Supply</Label>
                  <Input
                    value={deployMaxSupply}
                    onChange={(e) => setDeployMaxSupply(e.target.value)}
                    placeholder="Enter maximum supply"
                    type="number"
                  />
                </div>
                <Button 
                  onClick={() => deployMutation.mutate()}
                  disabled={deployMutation.isPending}
                  className="w-full"
                >
                  {deployMutation.isPending ? "Deploying..." : "Deploy"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Mint Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-[#E6C388]">
                <Upload className="mr-2 h-4 w-4" />
                Mint DRC-20
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Mint DRC-20 Tokens</DialogTitle>
                <DialogDescription>
                  Enter the details to mint tokens
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Token Ticker</Label>
                  <Input
                    value={selectedToken}
                    onChange={(e) => setSelectedToken(e.target.value)}
                    placeholder="Enter token ticker"
                  />
                </div>
                <div>
                  <Label>Amount</Label>
                  <Input
                    value={mintAmount}
                    onChange={(e) => setMintAmount(e.target.value)}
                    placeholder="Enter amount to mint"
                    type="number"
                  />
                </div>
                <Button 
                  onClick={() => mintMutation.mutate()}
                  disabled={mintMutation.isPending}
                  className="w-full"
                >
                  {mintMutation.isPending ? "Minting..." : "Mint"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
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
          {balances?.tokens?.map((token: any) => (
            <div key={token.ticker} className="flex items-center justify-between p-4 border-b border-[#E6C388]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center">
                  <SiDogecoin className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium text-black">{token.ticker}</h3>
                  <p className="text-sm text-black">{token.balance}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-black">{`Đ${token.price || '0.00'}`}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation Bar */}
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