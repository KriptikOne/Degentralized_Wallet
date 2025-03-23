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
import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/wallet-context";
import { useExchangeRate } from "@/lib/rate-service";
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
import { 
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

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
  
  // Use wallet context for balance
  const { balance, isLoading: walletLoading } = useWallet();
  
  // Use exchange rate service
  const { rate: dogePrice, isLoading: isExchangeRateLoading } = useExchangeRate();
  
  // Calculate balance as number
  const balanceValue = parseFloat(balance || "0");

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
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const dunesPerPage = 25; // 25 dunes per page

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
  
  // Sample dunes data with more tokens to demonstrate pagination
  const dunesData = [
    { name: "DuneCoin", amount: "500", price: "Đ250.00", change: "-2.50%" },
    { name: "SAND", amount: "1000", price: "Đ5,000.00", change: "+4.20%" },
    { name: "DESERT", amount: "750", price: "Đ1,500.75", change: "-6.15%" },
    { name: "OASIS", amount: "250", price: "Đ750.25", change: "+1.80%" },
    { name: "ARRAKIS", amount: "150", price: "Đ12,250.50", change: "+9.75%" },
    { name: "SPICE", amount: "5000", price: "Đ34.20", change: "+2.10%" },
    { name: "FREMEN", amount: "42", price: "Đ8,750.00", change: "+15.30%" },
    { name: "ATREIDES", amount: "89", price: "Đ4,200.00", change: "-3.50%" },
    { name: "HARKONNEN", amount: "66", price: "Đ6,666.00", change: "-6.66%" },
    { name: "SARDAUKAR", amount: "101", price: "Đ9,999.00", change: "+7.25%" },
    { name: "SHAI-HULUD", amount: "1", price: "Đ999,999.99", change: "+20.00%" },
    { name: "SIETCH", amount: "300", price: "Đ450.75", change: "-1.25%" },
    { name: "CRYSKNIFE", amount: "700", price: "Đ175.50", change: "+0.75%" },
    { name: "THOPTER", amount: "50", price: "Đ8,500.00", change: "+5.30%" },
    { name: "GLOW-GLOBE", amount: "1200", price: "Đ65.30", change: "-0.90%" },
    { name: "STILLSUIT", amount: "850", price: "Đ320.40", change: "+2.15%" },
    { name: "THUMPER", amount: "450", price: "Đ125.75", change: "-4.25%" },
    { name: "LASGUN", amount: "200", price: "Đ1,750.00", change: "+6.45%" },
    { name: "SANDWORM", amount: "5", price: "Đ125,000.00", change: "+12.30%" },
    { name: "MELANGE", amount: "10000", price: "Đ8.75", change: "+3.20%" },
    { name: "KWISATZ", amount: "1", price: "Đ1,000,000.00", change: "+25.00%" },
    { name: "WATER", amount: "5000", price: "Đ42.00", change: "+0.50%" },
    { name: "SHIELD", amount: "300", price: "Đ950.25", change: "-2.10%" },
    { name: "BENE-GESSERIT", amount: "75", price: "Đ15,000.00", change: "+8.45%" },
    { name: "MENTATS", amount: "120", price: "Đ4,500.00", change: "+5.75%" },
    { name: "SPACING-GUILD", amount: "40", price: "Đ25,000.00", change: "+10.30%" },
    { name: "FREMKIT", amount: "500", price: "Đ185.30", change: "-1.75%" },
    { name: "HOUSE-IX", amount: "80", price: "Đ7,500.00", change: "+4.20%" },
    { name: "ORNITHOPTER", amount: "25", price: "Đ12,000.00", change: "+6.80%" },
    { name: "MUADDIB", amount: "1", price: "Đ2,000,000.00", change: "+30.00%" }
  ];
  
  // Calculate pagination
  const totalPages = Math.ceil(dunesData.length / dunesPerPage);
  const indexOfLastDune = currentPage * dunesPerPage;
  const indexOfFirstDune = indexOfLastDune - dunesPerPage;
  const currentDunes = dunesData.slice(indexOfFirstDune, indexOfLastDune);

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
          {/* Show wallet balance from context instead of dune balances that may not work */}
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">
            {walletLoading ? "Loading..." : `Ð${balanceValue}`}
          </h1>
          <p className="text-muted-foreground">
            ${(balanceValue * dogePrice).toFixed(2)}
          </p>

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
                    placeholder="100000000"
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
                          title: "Amount Per mint",
                          description: "The max limit amount of Dunes per mint in each transaction",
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
                
                {/* Batch Minting Option */}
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
                              description: "Batch minting allows you to mint the same amount multiple times in a single transaction. For example, setting this to 10 will mint 10 times.",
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
                      Mint Dune <span className="ml-2">🐕</span>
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
                      // Show tooltip or explanation
                      toast({
                        title: "What is Dune Name?",
                        description: "The Name is a identifier for the Dune, similar to a ticker symbol for stocks (e.g., DOGE). It helps users quickly identify a specific Dune. Must contain only capitalized letters or spacers.",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <Input
                  value={deployParams.tick}
                  onChange={(e) => setDeployParams({...deployParams, tick: e.target.value})}
                  placeholder="e.g., DOGE·TO·THE·MOON"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-6 text-lg rounded-md"
                />
              </div>

              {/* Symbol */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Give it a Symbol!</Label>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "What is Dune Symbol?",
                        description: "The symbol is a unique identifier or representation of the Dune, often visual or alphanumeric. It may complement the tick for branding or recognition purposes. Should be a valid UTF-8 character.",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-sm text-amber-700 dark:text-amber-500">(One letter/character to encompass this masterpiece)</p>
                <Input
                  value={deployParams.symbol}
                  onChange={(e) => setDeployParams({...deployParams, symbol: e.target.value})}
                  placeholder="e.g., 🐕"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-6 text-lg rounded-md"
                />
              </div>

              {/* Premine Amount */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Premine your Dune?</Label>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "What is Dune Premine?",
                        description: "The premine refers to the initial amount of Dunes minted into creator wallet. This is 0 by default, but you can increase it if you want to start with some tokens.",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-sm text-amber-700 dark:text-amber-500">This is 0 by default, but you can if you want :)</p>
                <Input
                  value={deployParams.premine}
                  onChange={(e) => setDeployParams({...deployParams, premine: e.target.value})}
                  placeholder="0"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-6 text-lg rounded-md"
                />
              </div>

              {/* Total Supply Cap */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Does your token have a supply cap?</Label>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "What is Dune Supply Cap?",
                        description: "The supply cap is the maximum amount of Dunes that can exist or be distributed at any given time, including restrictions on minting or circulation.",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-sm text-amber-700 dark:text-amber-500">How many dunes can ever be minted?</p>
                <Input
                  value={deployParams.cap}
                  onChange={(e) => setDeployParams({...deployParams, cap: e.target.value})}
                  placeholder="e.g., 21000000"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-6 text-lg rounded-md"
                />
              </div>

              {/* Limit per mint */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Does your token have a mint limit?</Label>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "What is Dune Mint Limit?",
                        description: "The Limit is the max amount of Dunes each mint transaction can receives. This is how much of your token can be minted per mint while the mint is still open!",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-sm text-amber-700 dark:text-amber-500">This is how much of your token can be minted per mint while the mint is still open!</p>
                <Input
                  value={deployParams.limit}
                  onChange={(e) => setDeployParams({...deployParams, limit: e.target.value})}
                  placeholder="e.g., 1000"
                  type="number"
                  className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-6 text-lg rounded-md"
                />
              </div>
              
              {/* "LET ME COOK!" Button */}
              <div className="pt-2 pb-3">
                <div className="bg-amber-200/30 dark:bg-amber-900/30 p-4 rounded-md mb-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                    className={`w-full p-4 text-lg font-bold ${showAdvancedSettings 
                      ? 'bg-amber-500 text-white dark:bg-amber-600 dark:text-white border-amber-600' 
                      : 'bg-amber-200/50 dark:bg-amber-900/30 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'}`}
                  >
                    {showAdvancedSettings ? "HIDE ADVANCED SETTINGS" : "LET ME COOK!"}
                  </Button>
                </div>
                
                {!showAdvancedSettings && (
                  <div className="bg-amber-200/20 dark:bg-amber-900/20 p-4 rounded-md mb-3">
                    <h4 className="font-medium text-amber-900 dark:text-amber-400 mb-2">Using Default Settings:</h4>
                    <ul className="space-y-1 text-sm text-amber-800 dark:text-amber-300">
                      <li>• Dune Divisibility: 8</li>
                      <li>• Premine amount: 0</li>
                      <li>• Dune mining start at block height: None</li>
                      <li>• Dune mining end at block height: None</li>
                      <li>• Offset for start: None</li>
                      <li>• Offset for end: None</li>
                      <li>• Turbo Mode: Enabled</li>
                      <li>• Open Mint: Enabled</li>
                    </ul>
                  </div>
                )}
              </div>

              {/* Advanced Settings Section - Only shown when "LET ME COOK!" is clicked */}
              {showAdvancedSettings && (
                <>
                  {/* Divisibility */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">How many decimals do you want your dune to have?</Label>
                      <button 
                        type="button" 
                        className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                        onClick={() => {
                          toast({
                            title: "What is Dune Divisibility?",
                            description: "This specifies how many decimal places the Dune can be divided into, determining its smallest possible unit. For example, a divisibility of 8 would mean 0.00000001 is the smallest unit.",
                            duration: 8000,
                          });
                        }}
                      >
                        <CircleHelp className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="bg-amber-200/50 dark:bg-amber-900/50 p-3 rounded-md mt-1 mb-2">
                      <p className="text-sm text-amber-800 dark:text-amber-300 flex items-center">
                        <span className="bg-amber-300 dark:bg-amber-700 rounded-full p-1 mr-2">
                          <CircleHelp className="h-4 w-4" />
                        </span>
                        Minimal Required Divisibility!
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-400 ml-7">
                        Divisibility of Dune should be at least 0 to satisfy provided Supply Cap, Premine or Mint Limit! Maximum Divisibility: 20
                      </p>
                    </div>
                    <Input
                      value={deployParams.divisibility}
                      onChange={(e) => setDeployParams({...deployParams, divisibility: e.target.value})}
                      placeholder="8"
                      type="number"
                      className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-6 text-lg rounded-md"
                    />
                  </div>

                  {/* Block Height Section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Do you want to set a start and end block height?</Label>
                      <button 
                        type="button" 
                        className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                        onClick={() => {
                          toast({
                            title: "What is Dune Start Height and End Height?",
                            description: "Start - This indicates the specific Dogecoin blockchain block height where the Dune minting or its associated rules become active. End - This marks the Dogecoin blockchain block height where the Dune minting or specific rules are no longer valid, ensuring time-based limitations.",
                            duration: 8000,
                          });
                        }}
                      >
                        <CircleHelp className="h-5 w-5" />
                      </button>
                    </div>
                    <p className="text-sm text-amber-700 dark:text-amber-500">Current Block Height: {/* Add current block height here */}</p>
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center">
                        <Label className="w-48 text-amber-900 dark:text-amber-400">Block Height to start:</Label>
                        <Input
                          value={deployParams.heightStart}
                          onChange={(e) => setDeployParams({...deployParams, heightStart: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 rounded-md"
                        />
                      </div>
                      <div className="flex items-center">
                        <Label className="w-48 text-amber-900 dark:text-amber-400">Block Height to end:</Label>
                        <Input
                          value={deployParams.heightEnd}
                          onChange={(e) => setDeployParams({...deployParams, heightEnd: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 rounded-md"
                        />
                      </div>
                    </div>
                    <p className="text-sm text-amber-700 dark:text-amber-500 italic">Note: If block height end is specified you must have block height start!</p>
                  </div>

                  {/* Offset Section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Should your dune have an offset on the outputs?</Label>
                      <button 
                        type="button" 
                        className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                        onClick={() => {
                          toast({
                            title: "What is Dune Start Offset and End Offset?",
                            description: "This specifies the relative time or sequence within the blockchain where Dune-specific rules or attributes begin/expire.",
                            duration: 8000,
                          });
                        }}
                      >
                        <CircleHelp className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center">
                        <Label className="w-28 text-amber-900 dark:text-amber-400">Offset start:</Label>
                        <Input
                          value={deployParams.offsetStart}
                          onChange={(e) => setDeployParams({...deployParams, offsetStart: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 rounded-md"
                        />
                      </div>
                      <div className="flex items-center">
                        <Label className="w-28 text-amber-900 dark:text-amber-400">Offset end:</Label>
                        <Input
                          value={deployParams.offsetEnd}
                          onChange={(e) => setDeployParams({...deployParams, offsetEnd: e.target.value})}
                          placeholder="0"
                          type="number"
                          className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 rounded-md"
                        />
                      </div>
                    </div>
                    <p className="text-sm text-amber-700 dark:text-amber-500 italic">Note: If offset end is specified you must have offset start!</p>
                  </div>

                  {/* Advanced Options */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium text-amber-900 dark:text-amber-400">Advanced Settings</h3>

                    {/* Turbo Mode */}
                    <div className="flex items-center justify-between bg-amber-200/30 dark:bg-amber-900/30 p-3 rounded-md">
                      <div>
                        <Label className="text-amber-900 dark:text-amber-400 font-medium">Do you want to enable Turbo Mode?</Label>
                        <button 
                          type="button" 
                          className="ml-2 bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                          onClick={() => {
                            toast({
                              title: "What is Dune Turbo Mode?",
                              description: "The Turbo flag marks this transaction's etching as opting into future protocol changes. These protocol changes may increase light client validation costs, or just be highly degenerate.",
                              duration: 8000,
                            });
                          }}
                        >
                          <CircleHelp className="h-4 w-4" />
                        </button>
                      </div>
                      <Switch
                        checked={deployParams.turbo}
                        onCheckedChange={(checked) => setDeployParams({...deployParams, turbo: checked})}
                        className="data-[state=checked]:bg-amber-500 dark:data-[state=checked]:bg-amber-600"
                      />
                    </div>

                    {/* Open Mint */}
                    <div className="flex items-center justify-between bg-amber-200/30 dark:bg-amber-900/30 p-3 rounded-md">
                      <div>
                        <Label className="text-amber-900 dark:text-amber-400 font-medium">Allow open minting?</Label>
                        <p className="text-xs text-amber-700 dark:text-amber-500">When enabled, anyone can mint new Dunes</p>
                      </div>
                      <Switch
                        checked={deployParams.openMint}
                        onCheckedChange={(checked) => setDeployParams({...deployParams, openMint: checked})}
                        className="data-[state=checked]:bg-amber-500 dark:data-[state=checked]:bg-amber-600"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Summary and Deploy Button */}
              <div className="pt-4 border-t border-amber-200 dark:border-amber-700">
                <h3 className="text-lg font-bold text-amber-900 dark:text-amber-400 mb-3">Your Dune is ready to be deployed!</h3>
                <Button 
                  onClick={() => deployMutation.mutate()}
                  disabled={deployMutation.isPending || !deployParams.tick}
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white h-12 text-lg rounded-md"
                >
                  {deployMutation.isPending ? (
                    <span className="flex items-center">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Deploying...
                    </span>
                  ) : (
                    <span className="flex items-center">
                      Deploy DUNE! <span className="ml-2">🐕</span>
                    </span>
                  )}
                </Button>
              </div>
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
            {currentDunes.map((dune) => (
              <div key={dune.name} className="flex items-center justify-between p-3 rounded-lg bg-[#F5DEB3]/60 dark:bg-black/90 border border-[#E6C388]/30 dark:border-primary/20">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#F5DEB3]/70 dark:bg-black/60 flex items-center justify-center">
                    <SiDogecoin className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-black dark:text-primary">{dune.name}</h3>
                    <p className="text-sm text-black dark:text-primary/70">{dune.amount}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-black dark:text-primary">{dune.price}</p>
                  <p className="text-sm text-muted-foreground">
                    ${(parseFloat(dune.price.replace("Đ", "").replace(",", "")) * dogePrice).toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <Pagination className="mt-6">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                  
                  {/* Show current page indicator */}
                  <PaginationItem>
                    <span className="text-sm text-muted-foreground">
                      Page {currentPage} of {totalPages}
                    </span>
                  </PaginationItem>
                  
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}