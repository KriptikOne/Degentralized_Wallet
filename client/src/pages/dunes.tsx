import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload, Rocket, Home, ArrowLeft, RefreshCw } from "lucide-react";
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
  const [refreshing, setRefreshing] = useState(false);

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
  const { data: duneBalances, isLoading, refetch } = useQuery({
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

  // Handle refreshing balances
  const handleRefreshBalance = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
    toast({
      title: "Updated",
      description: "Your Dune balances have been refreshed",
    });
  };

  // Send Dune mutation
  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDune || !sendAmount || !recipientAddress) return;
      return await snapService.sendDune({
        addressIndex: 0,
        dune: selectedDune,
        amount: parseInt(sendAmount),
        toAddress: recipientAddress
      });
    },
    onSuccess: () => {
      toast({ title: "Dune sent successfully" });
      setSelectedDune("");
      setSendAmount("");
      setRecipientAddress("");
    },
    onError: (error) => {
      toast({ 
        title: "Failed to send Dune",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  });

  // Mint Dune mutation
  const mintMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDune || !mintAmount || !recipientAddress) return;
      return await snapService.mintDune({
        id: selectedDune,
        amount: mintAmount,
        receiver: recipientAddress,
        addressIndex: 0
      });
    },
    onSuccess: () => {
      toast({ title: "Dune minted successfully" });
      setSelectedDune("");
      setMintAmount("");
      setRecipientAddress("");
    },
    onError: (error) => {
      toast({ 
        title: "Failed to mint Dune",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  });

  // Deploy Dune mutation
  const deployMutation = useMutation({
    mutationFn: async () => {
      return await snapService.openDune(deployParams);
    },
    onSuccess: () => {
      toast({ title: "Dune deployed successfully" });
      setDeployParams({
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
    },
    onError: (error) => {
      toast({ 
        title: "Failed to deploy Dune",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  });

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3] dark:bg-black">
      {/* Back Button - Updated to navigate to tokens page */}
      <div className="flex items-center p-2">
        <Button variant="ghost" size="sm" onClick={() => navigate("/tokens")} className="text-primary">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      <div className="p-4 mb-6">
        {/* Balance Display with Refresh Button */}
        <div className="text-center mb-6 bg-[#F5DEB3] dark:bg-black p-4 rounded-lg relative">
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">
            {isLoading ? "Loading..." : `Đ${duneBalances?.totalBalance || "0.00"}`}
          </h1>
          <p className="text-red-500 bg-red-500/10 inline-block px-2 py-1 rounded-md">↓ Đ846.38</p>

          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute top-2 right-2 text-primary"
            onClick={handleRefreshBalance}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        {/* Send and Mint Buttons with Dialogs */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Send Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-[#E6C388] dark:border-primary">
                <Send className="mr-2 h-4 w-4" />
                Send Dunes
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000]">
              <DialogHeader>
                <DialogTitle className="dark:text-primary">Send Dune</DialogTitle>
                <DialogDescription className="dark:text-primary/70">
                  Enter the details to send Dune
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="dark:text-primary">Dune ID</Label>
                  <Input
                    value={selectedDune}
                    onChange={(e) => setSelectedDune(e.target.value)}
                    placeholder="Enter Dune ID"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>
                <div>
                  <Label className="dark:text-primary">Amount</Label>
                  <Input
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                    placeholder="Enter amount to send"
                    type="number"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>
                <div>
                  <Label className="dark:text-primary">Recipient Address</Label>
                  <Input
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder="Enter recipient's address"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>
                <Button 
                  onClick={() => sendMutation.mutate()}
                  disabled={sendMutation.isPending}
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white"
                >
                  {sendMutation.isPending ? "Sending..." : "Send"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Mint Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-[#E6C388] dark:border-primary">
                <Upload className="mr-2 h-4 w-4" />
                Mint Dunes
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000]">
              <DialogHeader>
                <DialogTitle className="dark:text-primary">Mint Dune</DialogTitle>
                <DialogDescription className="dark:text-primary/70">
                  Enter the details to mint Dune
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="dark:text-primary">Dune ID</Label>
                  <Input
                    value={selectedDune}
                    onChange={(e) => setSelectedDune(e.target.value)}
                    placeholder="Enter Dune ID"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>
                <div>
                  <Label className="dark:text-primary">Amount</Label>
                  <Input
                    value={mintAmount}
                    onChange={(e) => setMintAmount(e.target.value)}
                    placeholder="Enter amount to mint"
                    type="number"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>
                <div>
                  <Label className="dark:text-primary">Recipient Address</Label>
                  <Input
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder="Enter recipient's address"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>
                <Button 
                  onClick={() => mintMutation.mutate()}
                  disabled={mintMutation.isPending}
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white"
                >
                  {mintMutation.isPending ? "Minting..." : "Mint"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Deploy Dialog */}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full mb-4 border-[#E6C388] dark:border-primary">
              <Rocket className="mr-2 h-4 w-4" />
              Deploy Dunes
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto bg-[#F5DEB3] dark:bg-[#322000]">
            <DialogHeader>
              <DialogTitle className="dark:text-primary">Deploy New Dune</DialogTitle>
              <DialogDescription className="dark:text-primary/70">
                Enter the details for your new Dune
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="dark:text-primary">Ticker</Label>
                <Input
                  value={deployParams.tick}
                  onChange={(e) => setDeployParams({...deployParams, tick: e.target.value})}
                  placeholder="Enter ticker"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                />
              </div>
              <div>
                <Label className="dark:text-primary">Symbol</Label>
                <Input
                  value={deployParams.symbol}
                  onChange={(e) => setDeployParams({...deployParams, symbol: e.target.value})}
                  placeholder="Enter symbol"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                />
              </div>
              <div>
                <Label className="dark:text-primary">Limit per mint</Label>
                <Input
                  value={deployParams.limit}
                  onChange={(e) => setDeployParams({...deployParams, limit: e.target.value})}
                  placeholder="Enter limit per mint"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                />
              </div>
              <div>
                <Label className="dark:text-primary">Total Supply Cap</Label>
                <Input
                  value={deployParams.cap}
                  onChange={(e) => setDeployParams({...deployParams, cap: e.target.value})}
                  placeholder="Enter total supply cap"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                />
              </div>
              <div>
                <Label className="dark:text-primary">Divisibility</Label>
                <Input
                  value={deployParams.divisibility}
                  onChange={(e) => setDeployParams({...deployParams, divisibility: e.target.value})}
                  placeholder="Enter divisibility"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                />
              </div>
              <div>
                <Label className="dark:text-primary">Premine Amount</Label>
                <Input
                  value={deployParams.premine}
                  onChange={(e) => setDeployParams({...deployParams, premine: e.target.value})}
                  placeholder="Enter premine amount"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="dark:text-primary">Turbo Mode</Label>
                <Switch
                  checked={deployParams.turbo}
                  onCheckedChange={(checked) => setDeployParams({...deployParams, turbo: checked})}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="dark:text-primary">Open Mint</Label>
                <Switch
                  checked={deployParams.openMint}
                  onCheckedChange={(checked) => setDeployParams({...deployParams, openMint: checked})}
                />
              </div>
              <Button 
                onClick={() => deployMutation.mutate()}
                disabled={deployMutation.isPending}
                className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white"
              >
                {deployMutation.isPending ? "Deploying..." : "Deploy"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Swap Button */}
        <Button 
          variant="outline" 
          className="w-full mb-4 rounded-full border-[#E6C388] dark:border-primary"
        >
          Swap Dunes
        </Button>

        {/* DRC-20/Dunes Navigation */}
        <div className="flex gap-2 mb-4">
          <button 
            className="text-black dark:text-primary/50 hover:text-primary transition-colors"
            onClick={() => navigate("/tokens")}
          >
            DRC-20
          </button>
          <span className="text-primary font-medium">Dunes</span>
        </div>

        {/* Dunes List with Refresh Button */}
        <div className="space-y-2 bg-[#F5DEB3]/50 dark:bg-black p-4 rounded-lg">
          <div className="flex justify-between items-center p-4 border-b border-[#E6C388] dark:border-primary">
            <h2 className="font-semibold dark:text-amber-400">Your Dunes</h2>
          </div>

          <div className="space-y-4 mt-4">
            {[
              { name: "DuneCoin", amount: "500", price: "Đ250.00", change: "-2.50%", bgColor: "bg-amber-50 dark:bg-amber-950/30" },
              { name: "SAND", amount: "1000", price: "Đ5,000.00", change: "+4.20%", bgColor: "bg-yellow-50 dark:bg-yellow-950/30" },
              { name: "DESERT", amount: "750", price: "Đ1,500.75", change: "-6.15%", bgColor: "bg-orange-50 dark:bg-orange-950/30" },
              { name: "OASIS", amount: "250", price: "Đ750.25", change: "+1.80%", bgColor: "bg-rose-50 dark:bg-rose-950/30" }
            ].map((dune) => (
              <div key={dune.name} className={`flex items-center justify-between p-3 rounded-lg ${dune.bgColor} border border-[#E6C388]/30 dark:border-primary/20`}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center">
                    <SiDogecoin className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-black dark:text-primary">{dune.name}</h3>
                    <p className="text-sm text-black dark:text-primary/70">{dune.amount}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-black dark:text-primary">{dune.price}</p>
                  <p className={`text-sm ${
                    dune.change.startsWith('+') 
                      ? 'text-green-500 bg-green-500/10' 
                      : 'text-red-500 bg-red-500/10'
                  } px-2 py-1 rounded-md`}>
                    {dune.change}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}