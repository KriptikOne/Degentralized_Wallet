import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { 
  Send, 
  Plus, 
  Upload, 
  Rocket, 
  ArrowLeft, 
  RefreshCw, 
  CircleHelp,
  HelpCircle,
  Loader2
} from "lucide-react";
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
  const [batchMintEnabled, setBatchMintEnabled] = useState(false);
  const [batchMintCount, setBatchMintCount] = useState("10");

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
    turbo: true,
    openMint: true
  });
  
  // State to control advanced settings visibility
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);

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
          <p className="text-red-500 bg-red-500/10 inline-block px-3 py-1 rounded-full">↓ Đ846.38</p>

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
                <DialogTitle className="text-xl font-bold text-amber-900 dark:text-amber-400">Send Dune</DialogTitle>
                <DialogDescription className="text-amber-800 dark:text-amber-300">
                  Transfer Dune tokens to another address
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Dune ID or Name</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "How to Find Dunes",
                          description: "You can search for Dune names or IDs on wonky-ord.dogeord.io/dune/. Enter the name in ALL CAPS or the numeric ID.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Enter Dune ID or Name in ALL CAPS, e.g., "DOGECOIN•DUNES" or "5120026:114"</p>
                  <Input
                    value={selectedDune}
                    onChange={(e) => setSelectedDune(e.target.value)}
                    placeholder="DOGECOIN•DUNES or 5120026:114"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                  <div className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                    Check Dunes at <a href="https://wonky-ord.dogeord.io/dune/" target="_blank" rel="noopener noreferrer" className="text-amber-900 dark:text-amber-400 underline">wonky-ord.dogeord.io/dune/</a>
                  </div>
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Amount</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Send Amount",
                          description: "The amount of Dunes you want to send. This value should reflect your available balance of the selected Dune.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <Input
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                    placeholder="Enter amount to send"
                    type="number"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Recipient Address</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Recipient Address",
                          description: "The Dogecoin address where you want to send the Dunes. Make sure to double-check this address as transactions cannot be reversed.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <Input
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder="DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>
                
                <Button 
                  onClick={() => sendMutation.mutate()}
                  disabled={sendMutation.isPending || !selectedDune || !sendAmount || !recipientAddress}
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white h-12 text-lg rounded-md mt-4"
                >
                  {sendMutation.isPending ? (
                    <span className="flex items-center">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Sending...
                    </span>
                  ) : (
                    <span className="flex items-center">
                      Send Dune <span className="ml-2">🚀</span>
                    </span>
                  )}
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
                <DialogTitle className="text-xl font-bold text-amber-900 dark:text-amber-400">Mint Dune</DialogTitle>
                <DialogDescription className="text-amber-800 dark:text-amber-300">
                  Enter the details to mint Dune tokens
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Dune ID or Name</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "How to Find Dunes",
                          description: "You can search for Dune names or IDs on wonky-ord.dogeord.io/dune/. Enter the name in ALL CAPS or the numeric ID.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Enter Dune ID or Name in ALL CAPS, e.g., "DOGECOIN•DUNES" or "5120026:114"</p>
                  <Input
                    value={selectedDune}
                    onChange={(e) => setSelectedDune(e.target.value)}
                    placeholder="DOGECOIN•DUNES or 5120026:114"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                  <div className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                    Check Dunes at <a href="https://wonky-ord.dogeord.io/dune/" target="_blank" rel="noopener noreferrer" className="text-amber-900 dark:text-amber-400 underline">wonky-ord.dogeord.io/dune/</a>
                  </div>
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Amount Per mint</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Mint Amount",
                          description: "The max limit amount of Dunes per mint in each transaction.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">The max limit amount of Dunes per mint in each transaction</p>
                  <Input
                    value={mintAmount}
                    onChange={(e) => setMintAmount(e.target.value)}
                    placeholder="100000000"
                    type="number"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>
                
                {/* New Batch Minting Option */}
                <div className="space-y-2 bg-amber-200/20 dark:bg-amber-900/20 p-4 rounded-md">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Enable Batch Minting</Label>
                      <p className="text-xs text-amber-700 dark:text-amber-500 mt-1">Mint multiple times in one transaction</p>
                    </div>
                    <Switch
                      checked={batchMintEnabled}
                      onCheckedChange={(checked) => setBatchMintEnabled(checked)}
                      className="data-[state=checked]:bg-amber-500 dark:data-[state=checked]:bg-amber-600"
                    />
                  </div>
                  
                  {batchMintEnabled && (
                    <div className="mt-3">
                      <Label className="text-amber-900 dark:text-amber-400">Number of times to mint</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Input
                          value={batchMintCount}
                          onChange={(e) => setBatchMintCount(e.target.value)}
                          placeholder="10"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 rounded-md"
                        />
                        <button 
                          type="button" 
                          className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                          onClick={() => {
                            toast({
                              title: "Batch Minting",
                              description: "Batch minting allows you to mint the same amount multiple times in a single transaction. For example, setting this to 100 will mint 100 times.",
                              duration: 8000,
                            });
                          }}
                        >
                          <CircleHelp className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Recipient Address</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Recipient Address",
                          description: "The Dogecoin address where the minted Dunes should be sent. You can use your own address or another recipient's address.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <Input
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder="DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>
                
                <Button 
                  onClick={() => mintMutation.mutate()}
                  disabled={mintMutation.isPending || !selectedDune || !mintAmount || !recipientAddress}
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white h-12 text-lg rounded-md mt-4"
                >
                  {mintMutation.isPending ? (
                    <span className="flex items-center">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      {batchMintEnabled ? "Batch Minting..." : "Minting..."}
                    </span>
                  ) : (
                    <span className="flex items-center">
                      {batchMintEnabled ? `Batch Mint ${batchMintCount || ''} Dunes` : "Mint Dune"} <span className="ml-2">🐕</span>
                    </span>
                  )}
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
              <DialogTitle className="text-xl font-bold text-amber-900 dark:text-amber-400">Deploy a new Dune!</DialogTitle>
              <DialogDescription className="text-amber-800 dark:text-amber-300">
                Create your own Dune with customized parameters
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 mt-4">
              {/* Ticker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">What is it gonna be called?</Label>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "Dune Name",
                        description: "Choose a unique name for your Dune. Names must be in ALL CAPS and can include special characters like •",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <Input
                  value={deployParams.tick}
                  onChange={(e) => setDeployParams({...deployParams, tick: e.target.value.toUpperCase()})}
                  placeholder="DOGECOIN•DUNES"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                />
                <p className="text-xs text-amber-700 dark:text-amber-500">Must be in ALL CAPS</p>
              </div>
              
              {/* Symbol - Optional */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Symbol (Optional)</Label>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "Dune Symbol",
                        description: "An optional short symbol for your Dune, similar to stock symbols. If not provided, your Dune's name will be used.",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <Input
                  value={deployParams.symbol}
                  onChange={(e) => setDeployParams({...deployParams, symbol: e.target.value.toUpperCase()})}
                  placeholder="DOGE"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-4 text-lg rounded-md"
                />
              </div>
              
              {/* Limit */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Max Per Mint</Label>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "Max Per Mint",
                        description: "The maximum amount that can be minted in one transaction. Common values are 100000000 (1 DOGE) or higher.",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <Input
                  value={deployParams.limit}
                  onChange={(e) => setDeployParams({...deployParams, limit: e.target.value})}
                  placeholder="100000000"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-4 text-lg rounded-md"
                />
                <p className="text-xs text-amber-700 dark:text-amber-500">Recommended: 100000000 (1 DOGE)</p>
              </div>
              
              {/* Toggle for Advanced Settings */}
              <div className="flex items-center justify-between bg-amber-200/50 dark:bg-amber-900/30 p-3 rounded-md">
                <div>
                  <h3 className="text-lg font-medium text-amber-900 dark:text-amber-400">LET ME COOK! 👨‍🍳</h3>
                  <p className="text-xs text-amber-700 dark:text-amber-500">Show advanced Dune settings</p>
                </div>
                <Switch
                  checked={showAdvancedSettings}
                  onCheckedChange={setShowAdvancedSettings}
                  className="data-[state=checked]:bg-amber-500 dark:data-[state=checked]:bg-amber-600"
                />
              </div>

              {showAdvancedSettings && (
                <div className="space-y-6 border-2 border-amber-400/50 dark:border-amber-700/30 p-4 rounded-md">
                  <h3 className="text-lg font-bold text-amber-900 dark:text-amber-400">Advanced Settings</h3>
                  
                  {/* Divisibility */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-md font-medium text-amber-900 dark:text-amber-400">Divisibility</Label>
                      <button 
                        type="button" 
                        className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                        onClick={() => {
                          toast({
                            title: "Divisibility",
                            description: "How many decimal places your Dune can be divided into. Standard is 8 (like Bitcoin).",
                            duration: 8000,
                          });
                        }}
                      >
                        <CircleHelp className="h-5 w-5" />
                      </button>
                    </div>
                    <Input
                      value={deployParams.divisibility}
                      onChange={(e) => setDeployParams({...deployParams, divisibility: e.target.value})}
                      placeholder="8"
                      type="number"
                      min="0"
                      max="18"
                      className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                    />
                    <p className="text-xs text-amber-700 dark:text-amber-500">Recommended: 8</p>
                  </div>
                  
                  {/* Cap */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-md font-medium text-amber-900 dark:text-amber-400">Cap (Total Supply)</Label>
                      <button 
                        type="button" 
                        className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                        onClick={() => {
                          toast({
                            title: "Cap (Total Supply)",
                            description: "The maximum total supply of your Dune. If you leave it empty, there will be no max supply.",
                            duration: 8000,
                          });
                        }}
                      >
                        <CircleHelp className="h-5 w-5" />
                      </button>
                    </div>
                    <Input
                      value={deployParams.cap}
                      onChange={(e) => setDeployParams({...deployParams, cap: e.target.value})}
                      placeholder="Leave empty for no cap"
                      type="number"
                      className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                    />
                  </div>
                  
                  {/* Premine */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-md font-medium text-amber-900 dark:text-amber-400">Premine Amount</Label>
                      <button 
                        type="button" 
                        className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                        onClick={() => {
                          toast({
                            title: "Premine Amount",
                            description: "Amount of tokens to mint immediately upon deployment. Default is 0.",
                            duration: 8000,
                          });
                        }}
                      >
                        <CircleHelp className="h-5 w-5" />
                      </button>
                    </div>
                    <Input
                      value={deployParams.premine}
                      onChange={(e) => setDeployParams({...deployParams, premine: e.target.value})}
                      placeholder="0"
                      type="number"
                      className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                    />
                  </div>
                  
                  {/* Height and Offset */}
                  <div className="space-y-4">
                    <h4 className="text-md font-medium text-amber-900 dark:text-amber-400">Height and Offset Restrictions</h4>
                    <p className="text-xs text-amber-700 dark:text-amber-500">
                      These settings allow you to restrict minting to specific block ranges. 
                      Leave at default for no restrictions.
                    </p>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm text-amber-900 dark:text-amber-400">Height Start</Label>
                        <Input
                          value={deployParams.heightStart}
                          onChange={(e) => setDeployParams({...deployParams, heightStart: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                        />
                      </div>
                      <div>
                        <Label className="text-sm text-amber-900 dark:text-amber-400">Height End</Label>
                        <Input
                          value={deployParams.heightEnd}
                          onChange={(e) => setDeployParams({...deployParams, heightEnd: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm text-amber-900 dark:text-amber-400">Offset Start</Label>
                        <Input
                          value={deployParams.offsetStart}
                          onChange={(e) => setDeployParams({...deployParams, offsetStart: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                        />
                      </div>
                      <div>
                        <Label className="text-sm text-amber-900 dark:text-amber-400">Offset End</Label>
                        <Input
                          value={deployParams.offsetEnd}
                          onChange={(e) => setDeployParams({...deployParams, offsetEnd: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Flags */}
                  <div className="space-y-4">
                    <h4 className="text-md font-medium text-amber-900 dark:text-amber-400">Dune Features</h4>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-md font-medium text-amber-900 dark:text-amber-400">Enable Turbo</Label>
                        <p className="text-xs text-amber-700 dark:text-amber-500">Allows fast minting of Dunes</p>
                      </div>
                      <Switch
                        checked={deployParams.turbo}
                        onCheckedChange={(checked) => setDeployParams({...deployParams, turbo: checked})}
                        className="data-[state=checked]:bg-amber-500 dark:data-[state=checked]:bg-amber-600"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-md font-medium text-amber-900 dark:text-amber-400">Open Mint</Label>
                        <p className="text-xs text-amber-700 dark:text-amber-500">Allow anyone to mint this Dune</p>
                      </div>
                      <Switch
                        checked={deployParams.openMint}
                        onCheckedChange={(checked) => setDeployParams({...deployParams, openMint: checked})}
                        className="data-[state=checked]:bg-amber-500 dark:data-[state=checked]:bg-amber-600"
                      />
                    </div>
                  </div>
                </div>
              )}
              
              {/* Deploy Button */}
              <Button 
                variant="default" 
                className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white h-12 text-lg"
                onClick={() => deployMutation.mutate()}
                disabled={deployMutation.isPending || !deployParams.tick || !deployParams.limit}
              >
                {deployMutation.isPending ? (
                  <span className="flex items-center">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Deploying...
                  </span>
                ) : (
                  <span className="flex items-center">
                    Deploy Dune <span className="ml-2">🚀</span>
                  </span>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dune List */}
        {isLoading ? (
          <div className="text-center p-10">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-primary">Loading your Dunes...</p>
          </div>
        ) : duneBalances?.dunes && duneBalances.dunes.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {duneBalances.dunes.map((dune, idx) => (
              <div key={idx} className="bg-[#F8EED8]/60 dark:bg-[#322000] p-4 rounded-lg flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-bold text-amber-900 dark:text-amber-400">
                    {dune.tick || dune.id}
                  </h3>
                  <p className="text-sm text-amber-700 dark:text-amber-500">
                    Balance: {dune.balance || "0"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="border-amber-400 dark:border-amber-700"
                    onClick={() => {
                      setSelectedDune(dune.id);
                      document.getElementById('send-dialog-trigger')?.click();
                    }}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="border-amber-400 dark:border-amber-700"
                    onClick={() => {
                      setSelectedDune(dune.id);
                      document.getElementById('mint-dialog-trigger')?.click();
                    }}
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center p-10 bg-[#F8EED8]/60 dark:bg-[#322000] rounded-lg">
            <SiDogecoin className="w-12 h-12 mx-auto text-amber-600 dark:text-amber-400 mb-4" />
            <h3 className="text-xl font-bold text-amber-900 dark:text-amber-400 mb-2">No Dunes Found</h3>
            <p className="text-amber-700 dark:text-amber-500 mb-4">
              You don't have any Dunes yet. Deploy a new one or mint an existing Dune!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
