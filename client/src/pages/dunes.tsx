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
  const [selectedDuneForDetails, setSelectedDuneForDetails] = useState<EnhancedDune | null>(null);
  const [selectedDuneMetadata, setSelectedDuneMetadata] = useState<DuneMetadata | null>(null);
  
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
  
  // Define the Dune types for the application
  interface DuneBalance {
    id: string;
    amount: string;
    name?: string;
  }
  
  interface DuneMetadata {
    id: string;
    name?: string;
    symbol: string;
    limit: string;
    cap?: string;
    divisibility: string | number;
    creator?: string;
    openMint?: boolean;
    turbo?: boolean;
    image?: string;
    description?: string;
    createdAt?: string;
    supply?: string;
    mintStart?: string;
    mintEnd?: string;
    premine?: string;
    preminePercentage?: string;
    burned?: string;
    mintable?: boolean | string;
    number?: string;
    timestamp?: string;
    etchingBlock?: string;
    etchingTransaction?: string;
    etching?: string;
    mints?: string;
    remaining?: string;
    totalMinted?: string;
    holders?: string;
    source?: string;
  }
  
  interface EnhancedDune {
    id: string;
    name: string;
    symbol?: string;
    amount: string;
    price: string;
    change?: string;
    metadata?: DuneMetadata;
  }
  
  // State for dune metadata
  const [duneMetadata, setDuneMetadata] = useState<Record<string, DuneMetadata>>({});
  
  // Fetch metadata for dunes
  useEffect(() => {
    const fetchDuneMetadata = async () => {
      if (!duneBalances?.dunes || duneBalances.dunes.length === 0) return;
      
      // Limit to first 5 dunes for initial metadata fetch to prevent too many requests
      const dunesToFetch = duneBalances.dunes.slice(0, 5);
      
      for (const dune of dunesToFetch) {
        try {
          console.log(`Fetching metadata for Dune ${dune.id}...`);
          const metadata = await snapService.fetchDuneMetadata({ duneId: dune.id });
          if (metadata) {
            setDuneMetadata(prev => ({
              ...prev,
              [dune.id]: metadata
            }));
            console.log(`Dune Info:`, metadata);
          }
        } catch (error) {
          console.error(`Failed to fetch metadata for Dune ${dune.id}:`, error);
        }
      }
    };
    
    fetchDuneMetadata();
  }, [duneBalances]);
  
  // Get additional metadata for a specific dune when selected
  const fetchAdditionalMetadata = async (duneId: string) => {
    if (duneMetadata[duneId]) return duneMetadata[duneId]; // Already fetched
    
    try {
      console.log(`Fetching metadata for Dune ${duneId}...`);
      const response = await fetch(`/api/dunes/${duneId}/metadata`);
      if (response.ok) {
        const metadata = await response.json();
        setDuneMetadata(prev => ({
          ...prev,
          [duneId]: metadata
        }));
        console.log(`Dune metadata fetched:`, metadata);
        return metadata;
      }
    } catch (error) {
      console.error(`Failed to fetch metadata for Dune ${duneId}:`, error);
    }
    
    return null;
  };
  
  // Transform dune balances to enhanced dunes with metadata
  const getDunesData = (): EnhancedDune[] => {
    if (!duneBalances?.dunes) return [];
    
    return duneBalances.dunes.map((dune: { 
      id: string; 
      name?: string; 
      balance: string | number; 
      amount?: string | number;
      symbol?: string;
      decimals?: number;
    }) => {
      const metadata = duneMetadata[dune.id];
      
      // Use balance from API, fallback to amount, then to metadata
      const balance = dune.balance || dune.amount || "0";
      
      // Use symbol from API response or metadata
      const symbol = dune.symbol || metadata?.symbol;
      
      return {
        id: dune.id,
        name: dune.name || metadata?.name || `Dune ${dune.id}`,
        symbol: symbol,
        amount: balance.toString(),
        price: "N/A", // Could be fetched from external API
        change: undefined,
        metadata: {
          ...metadata,
          decimals: dune.decimals || metadata?.divisibility || "0"
        }
      };
    });
  };
  
  // Use real data from the Dune balances API, or empty array if not available
  const dunesData: EnhancedDune[] = getDunesData();
  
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
        <div className="text-center mb-6 bg-[#F5DEB3] dark:bg-black p-4 rounded-lg">
          <div className="relative">
            <SiDogecoin className="h-16 w-16 sm:h-24 sm:w-24 mx-auto text-primary stable-gold-glow" />
            
            {/* Current Dogecoin Price */}
            <div 
              className="absolute -top-10 -right-2 sm:-top-10 sm:right-2 bg-[#FEF5D4] dark:bg-[#2B2312] border border-amber-300/50 dark:border-amber-700/50 text-amber-900 dark:text-amber-200 px-2.5 py-1.5 rounded-full text-sm font-medium shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <SiDogecoin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 stable-gold-glow" />
              <span>${dogePrice.toFixed(4)}</span>
              {isExchangeRateLoading && <RefreshCw className="h-3.5 w-3.5 animate-spin ml-1" />}
            </div>
            
            <Button 
              variant="ghost" 
              size="sm" 
              className="absolute top-0 right-1 sm:right-4 text-primary h-8 w-8" 
              onClick={handleRefreshBalance}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-primary">
              Ð{walletLoading ? "0.000" : balanceValue.toFixed(3)}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground bg-amber-100/20 dark:bg-amber-950/40 text-black dark:text-amber-400 inline-block px-2 py-1 rounded-md">
              ${(balanceValue * dogePrice).toFixed(2)} USD
            </p>
          </div>
        </div>

        {/* Send and Mint Buttons with Dialogs */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Send Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-[#E6C388] dark:border-primary doge-button-glow">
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
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white h-12 text-lg rounded-md mt-4 doge-button-glow"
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
              <Button variant="outline" className="border-[#E6C388] dark:border-primary doge-button-glow">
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
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white h-12 text-lg rounded-md mt-4 doge-button-glow"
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
            <Button variant="outline" className="w-full mb-4 border-[#E6C388] dark:border-primary doge-button-glow">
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
                    className={`w-full p-4 text-lg font-bold doge-button-glow ${showAdvancedSettings 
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
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white h-12 text-lg rounded-md doge-button-glow"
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
          className="w-full mb-4 rounded-full border-[#E6C388] dark:border-primary doge-button-glow"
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
          <span className="text-primary font-medium stable-gold-glow">Dunes</span>
        </div>

        {/* Dunes List with Refresh Button */}
        <div className="space-y-2 bg-[#F5DEB3]/50 dark:bg-black p-4 rounded-lg">
          <div className="flex justify-between items-center p-4 border-b border-[#E6C388] dark:border-primary">
            <h2 className="font-semibold dark:text-amber-400 stable-gold-glow">Your Dunes</h2>
          </div>

          <div className="space-y-4 mt-4">
            {currentDunes.length > 0 ? (
              currentDunes.map((dune: EnhancedDune) => (
                <div 
                  key={dune.id} 
                  className="flex items-center justify-between p-3 rounded-lg bg-[#F5DEB3]/60 dark:bg-black/90 border border-[#E6C388]/30 dark:border-primary/20 hover:border-primary/50 dark:hover:border-primary/40 cursor-pointer"
                  onClick={async () => {
                    // Set the selected dune
                    setSelectedDuneForDetails(dune);
                    
                    // Load metadata if not already loaded
                    let metadata = duneMetadata[dune.id];
                    if (!metadata) {
                      metadata = await fetchAdditionalMetadata(dune.id);
                    }
                    setSelectedDuneMetadata(metadata);
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#F5DEB3]/70 dark:bg-black/60 flex items-center justify-center border border-amber-400/30">
                      <SiDogecoin className="w-6 h-6 text-primary stable-gold-glow" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-1">
                        <h3 className="font-medium text-black dark:text-primary stable-gold-glow">{dune.name}</h3>
                        {dune.metadata?.symbol && (
                          <span className="text-xs font-medium bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">
                            {dune.metadata.symbol}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <p className="text-sm text-black dark:text-primary/70">
                          Amount: {dune.amount}
                        </p>
                        {dune.metadata?.openMint && (
                          <span className="text-xs font-medium bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300 px-1.5 py-0.5 rounded">
                            Open Mint
                          </span>
                        )}
                        {dune.metadata?.turbo && (
                          <span className="text-xs font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 px-1.5 py-0.5 rounded">
                            Turbo
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <div className="flex items-center space-x-1">
                      <p className="font-medium text-black dark:text-primary">ID: {dune.id.split(':')[0]}</p>
                      <HelpCircle 
                        className="h-4 w-4 text-primary/60 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://wonky-ord.dogeord.io/dune/${dune.id}`, '_blank');
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Click for details
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#F5DEB3]/30 dark:bg-amber-900/20 flex items-center justify-center">
                  <SiDogecoin className="w-8 h-8 text-primary/50" />
                </div>
                <h3 className="text-lg font-medium text-black dark:text-primary mb-2 stable-gold-glow">No Dunes Found</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  You don't have any Dunes yet. Click on "Deploy Dune" to create your first Dune token, or use "Mint Dunes" to mint existing Dunes.
                </p>
              </div>
            )}
            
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

      {/* Dune Details Dialog */}
      <Dialog open={selectedDuneForDetails !== null} onOpenChange={() => {
        setSelectedDuneForDetails(null);
        setSelectedDuneMetadata(null);
      }}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto bg-[#F5DEB3] dark:bg-[#322000]">
          <DialogHeader>
            <DialogTitle className="text-amber-600 dark:text-amber-400">
              Dune Details: {selectedDuneForDetails?.name || selectedDuneForDetails?.id}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {selectedDuneForDetails && (
              <>
                {/* Basic Information */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-black dark:text-amber-400">ID</label>
                    <p className="text-sm text-black dark:text-white">
                      {selectedDuneForDetails.id}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-black dark:text-amber-400">Number</label>
                    <p className="text-sm text-black dark:text-white">
                      {selectedDuneMetadata?.number || 'Loading...'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-black dark:text-amber-400">Symbol</label>
                    <p className="text-sm text-black dark:text-white">
                      {selectedDuneMetadata?.symbol || 'Loading...'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-black dark:text-amber-400">Balance</label>
                    <p className="text-sm text-black dark:text-white">
                      {selectedDuneForDetails.amount}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-black dark:text-amber-400">Divisibility</label>
                    <p className="text-sm text-black dark:text-white">
                      {selectedDuneMetadata?.divisibility ?? 'Loading...'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-black dark:text-amber-400">Timestamp</label>
                    <p className="text-sm text-black dark:text-white">
                      {selectedDuneMetadata?.timestamp || 'Loading...'}
                    </p>
                  </div>
                </div>

                {/* Supply Information */}
                <div className="border-t border-amber-200 dark:border-amber-800 pt-4">
                  <h4 className="text-md font-medium text-black dark:text-amber-400 mb-3">Supply Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Supply</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.supply || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Premine</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.premine || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Premine Percentage</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.preminePercentage || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Burned</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.burned || 'Loading...'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Minting Information */}
                <div className="border-t border-amber-200 dark:border-amber-800 pt-4">
                  <h4 className="text-md font-medium text-black dark:text-amber-400 mb-3">Minting Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Start</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.mintStart || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">End</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.mintEnd || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Amount</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.limit || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Mints</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.mints || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Cap</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.cap || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Remaining</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.remaining || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Mintable</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.mintable || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Turbo</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.turbo || 'Loading...'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Transaction Information */}
                <div className="border-t border-amber-200 dark:border-amber-800 pt-4">
                  <h4 className="text-md font-medium text-black dark:text-amber-400 mb-3">Transaction Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Etching Block</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.etchingBlock || 'Loading...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Etching Transaction</label>
                      <p className="text-sm text-black dark:text-white">
                        {selectedDuneMetadata?.etchingTransaction || 'Loading...'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="text-sm font-medium text-black dark:text-amber-400">Etching Hash</label>
                    <p className="text-xs text-black dark:text-white font-mono break-all">
                      {selectedDuneMetadata?.etching || 'Loading...'}
                    </p>
                  </div>
                </div>

                {/* Source Information */}
                {selectedDuneMetadata?.source && (
                  <div className="border-t border-amber-200 dark:border-amber-800 pt-4">
                    <div>
                      <label className="text-sm font-medium text-black dark:text-amber-400">Data Source</label>
                      <p className="text-xs text-black dark:text-white">
                        {selectedDuneMetadata.source}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}