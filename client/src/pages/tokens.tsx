import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload, ArrowLeft, CircleHelp, X, Loader2, RefreshCw, Ban, CircleDollarSign, Rocket } from "lucide-react";
import { useWallet } from "@/contexts/wallet-context";
import { useExchangeRate } from "@/lib/rate-service";
import { snapService } from "@/lib/snap-service";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";

// Define token interfaces
interface TokenData {
  name: string;
  amount: string;
  transferable?: string;
  totalBalance?: string;
  price: string;
  icon?: string;
  ticker: string;
}

interface TokenMetadata {
  ticker: string;
  name?: string;
  description?: string;
  maxSupply: string;
  limit: string;
  mintCount?: number;
  deployer?: string;
  deployTimestamp?: string;
  image?: string;
  verified?: boolean;
}
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export default function Tokens() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedToken, setSelectedToken] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");

  // Create/Deploy DRC20 Modal State
  const [createTokenOpen, setCreateTokenOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"deploy" | "mint">("deploy");

  // Send Modal State
  const [sendOpen, setSendOpen] = useState(false);

  // Help Dialog State
  const [showHelp, setShowHelp] = useState(false);
  
  // Token Details Dialog State
  const [tokenDetailsOpen, setTokenDetailsOpen] = useState(false);
  const [selectedTokenForDetails, setSelectedTokenForDetails] = useState<string>("");
  const [tokenDetailsData, setTokenDetailsData] = useState<any>(null);
  const [loadingTokenDetails, setLoadingTokenDetails] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const tokensPerPage = 25; // 25 tokens per page

  // Deploy Form State
  const [deployData, setDeployData] = useState({
    address: "",
    ticker: "",
    maxSupply: "",
    lim: ""
  });

  // Mint Form State
  const [mintData, setMintData] = useState({
    ticker: "",
    amount: ""
  });

  // Send Form State
  const [sendData, setSendData] = useState({
    ticker: "",
    amount: "",
    toAddress: "",
    utxo: ""
  });

  // Loading state
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Use wallet context for all data including cached tokens
  const { 
    balance, 
    isLoading: walletLoading,
    drc20Tokens: contextDrc20Tokens,
    duneTokens: contextDuneTokens,
    isDrc20Loading,
    isDunesLoading,
    refreshDRC20Tokens,
    refreshDuneTokens,
    address
  } = useWallet();
  
  // Use exchange rate service with update function
  const { rate: dogePrice, isLoading: isExchangeRateLoading, update: updateExchangeRate } = useExchangeRate();
  
  // Token metadata state
  const [tokenMetadata, setTokenMetadata] = useState<Record<string, TokenMetadata>>({});
  
  // Transform DRC20 tokens from wallet context to TokenData format
  const drc20Tokens: TokenData[] = contextDrc20Tokens.map((token: any) => ({
    name: token.tick || token.ticker || token.name,
    ticker: token.tick || token.ticker,
    amount: token.amount?.toString() || token.balance?.toString() || "0",
    transferable: token.Transferable?.toString() || token.transferable?.toString() || "0",
    totalBalance: token.total?.toString() || token.amount?.toString() || token.balance?.toString() || "0",
    price: "N/A",
    icon: undefined
  }));

  // Get Dunes tokens from backend API with caching
  const { data: duneTokensData, isLoading: isDuneTokensLoading, refetch: refetchDuneTokens } = useQuery({
    queryKey: ['dune-tokens', address],
    queryFn: async () => {
      if (!address) return [];
      
      try {
        console.log("Fetching Dunes tokens from backend API...");
        const response = await fetch(`/api/blockchain/address/${address}/dunes`);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        console.log("Dunes API Response:", data);
        
        if (data.tokens && Array.isArray(data.tokens)) {
          // Cache successful response
          localStorage.setItem('doge_cached_dunes_api', JSON.stringify(data.tokens));
          localStorage.setItem('doge_cached_dunes_api_timestamp', Date.now().toString());
          
          return data.tokens;
        }
        
        return [];
      } catch (error) {
        console.error('Failed to fetch Dunes tokens:', error);
        
        // Try to load from cache on error
        const cachedDunes = localStorage.getItem('doge_cached_dunes_api');
        if (cachedDunes) {
          try {
            console.log("Using cached Dunes data due to API error");
            return JSON.parse(cachedDunes);
          } catch (parseError) {
            console.error("Error parsing cached Dunes:", parseError);
          }
        }
        
        return [];
      }
    },
    enabled: !!address,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false
  });

  // Get DRC20 tokens from backend API with caching  
  const { data: backendDrc20Data, isLoading: isBackendDrc20Loading, refetch: refetchBackendDrc20 } = useQuery({
    queryKey: ['drc20-backend', address],
    queryFn: async () => {
      if (!address) return [];
      
      try {
        console.log("Fetching DRC20 tokens from backend API...");
        const response = await fetch(`/api/blockchain/address/${address}/drc20`);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        console.log("DRC20 API Response:", data);
        
        if (data.tokens && Array.isArray(data.tokens)) {
          // Cache successful response
          localStorage.setItem('doge_cached_drc20_api', JSON.stringify(data.tokens));
          localStorage.setItem('doge_cached_drc20_api_timestamp', Date.now().toString());
          
          return data.tokens;
        }
        
        return [];
      } catch (error) {
        console.error('Failed to fetch DRC20 tokens:', error);
        
        // Try to load from cache on error
        const cachedDrc20 = localStorage.getItem('doge_cached_drc20_api');
        if (cachedDrc20) {
          try {
            console.log("Using cached DRC20 data due to API error");
            return JSON.parse(cachedDrc20);
          } catch (parseError) {
            console.error("Error parsing cached DRC20:", parseError);
          }
        }
        
        return [];
      }
    },
    enabled: !!address,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false
  });

  // Combine context DRC20 tokens with backend data
  const combinedDrc20Tokens = [...drc20Tokens];
  if (backendDrc20Data && Array.isArray(backendDrc20Data)) {
    backendDrc20Data.forEach((backendToken: any) => {
      const exists = combinedDrc20Tokens.find(t => t.ticker === (backendToken.tick || backendToken.ticker));
      if (!exists) {
        combinedDrc20Tokens.push({
          name: backendToken.tick || backendToken.ticker,
          ticker: backendToken.tick || backendToken.ticker,
          amount: backendToken.amount?.toString() || "0",
          transferable: backendToken.Transferable?.toString() || "0",
          totalBalance: backendToken.total?.toString() || backendToken.amount?.toString() || "0",
          price: "N/A",
          icon: undefined
        });
      }
    });
  }

  // Loading states
  const isLoadingTokens = isDrc20Loading || isBackendDrc20Loading;
  const isLoadingDunes = isDunesLoading || isDuneTokensLoading;
  
  // Fetch token metadata for tokens
  useEffect(() => {
    const fetchTokenMetadata = async () => {
      if (!drc20Tokens || drc20Tokens.length === 0) return;
      
      // Limit to first 5 tokens for initial metadata fetch to prevent too many requests
      const tokensToFetch = drc20Tokens.slice(0, 5);
      
      for (const token of tokensToFetch) {
        try {
          console.log(`Fetching metadata for token ${token.ticker}...`);
          const metadata = await snapService.getDrc20InfoObject(token.ticker);
          if (metadata) {
            setTokenMetadata(prev => ({
              ...prev,
              [token.ticker]: metadata
            }));
            console.log(`Token Info:`, metadata);
          }
        } catch (error) {
          console.error(`Failed to fetch metadata for token ${token.ticker}:`, error);
        }
      }
    };
    
    fetchTokenMetadata();
  }, [drc20Tokens]);
  
  // Get additional metadata for a specific token when needed
  const fetchAdditionalTokenMetadata = async (ticker: string) => {
    if (tokenMetadata[ticker]) return; // Already fetched
    
    try {
      console.log(`Fetching metadata for token ${ticker}...`);
      const metadata = await snapService.getDrc20InfoObject(ticker);
      if (metadata) {
        setTokenMetadata(prev => ({
          ...prev,
          [ticker]: metadata
        }));
        console.log(`Token Info:`, metadata);
      }
    } catch (error) {
      console.error(`Failed to fetch metadata for token ${ticker}:`, error);
    }
  };

  // Function to fetch comprehensive token details from Ordifind
  const fetchTokenDetails = async (ticker: string) => {
    setLoadingTokenDetails(true);
    setTokenDetailsData(null);
    try {
      const response = await fetch(`/api/drc20/token/${ticker}`);
      if (response.ok) {
        const data = await response.json();
        setTokenDetailsData(data);
        console.log(`Detailed token data for ${ticker}:`, data);
      } else {
        console.error(`Failed to fetch token details: ${response.status}`);
        setTokenDetailsData({ error: 'Failed to fetch token details' });
      }
    } catch (error) {
      console.error(`Error fetching token details for ${ticker}:`, error);
      setTokenDetailsData({ error: 'Network error' });
    } finally {
      setLoadingTokenDetails(false);
    }
  };

  // Handle refreshing balances and tokens
  const handleRefreshBalance = async () => {
    setRefreshing(true);
    try {
      // Update exchange rate first
      await updateExchangeRate();
      // Then update token data
      await Promise.all([
        refreshDRC20Tokens(), 
        refreshDuneTokens()
      ]);
      toast({
        title: "Updated",
        description: "Your token balances have been refreshed",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to refresh data",
        variant: "destructive"
      });
    } finally {
      setRefreshing(false);
    }
  };

  // Handle Deploy DRC20
  const handleDeploy = async () => {
    try {
      setLoading(true);
      const [commitTxId, revealTxId] = await snapService.deployDRC20({
        ticker: deployData.ticker,
        maxSupply: parseInt(deployData.maxSupply),
        lim: deployData.lim ? parseInt(deployData.lim) : undefined,
        decimals: 8 // Default to 8 decimals
      });

      toast({
        title: "Success",
        description: `Token deployed! Commit TX: ${commitTxId.slice(0, 8)}..., Reveal TX: ${revealTxId.slice(0, 8)}...`,
      });
      setCreateTokenOpen(false);
      
      // Refresh token list after deployment
      await Promise.all([refreshDRC20Tokens(), refreshDuneTokens()]);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to deploy token",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle Mint DRC20
  const handleMint = async () => {
    try {
      setLoading(true);
      const [commitTxId, revealTxId] = await snapService.mintDRC20({
        ticker: mintData.ticker,
        amount: mintData.amount
      });

      toast({
        title: "Success",
        description: `Tokens minted! Commit TX: ${commitTxId.slice(0, 8)}..., Reveal TX: ${revealTxId.slice(0, 8)}...`,
      });
      setCreateTokenOpen(false);
      
      // Refresh token list after minting
      await Promise.all([refetchDuneTokens(), refetchBackendDrc20(), refreshDRC20Tokens()]);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to mint tokens",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle Send DRC20
  const handleSend = async () => {
    try {
      setLoading(true);
      const txId = await snapService.sendDRC20({
        ticker: sendData.ticker,
        amount: sendData.amount,
        toAddress: sendData.toAddress,
        utxo: sendData.utxo
      });

      toast({
        title: "Success",
        description: `Tokens sent! TX: ${txId.slice(0, 8)}...`,
      });
      setSendOpen(false);
      
      // Refresh token list after sending
      await Promise.all([refetchDuneTokens(), refetchBackendDrc20(), refreshDRC20Tokens()]);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send tokens",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Function to handle opening deploy modal
  const openDeployModal = () => {
    setActiveTab("deploy");
    setCreateTokenOpen(true);
  };

  // Function to handle opening mint modal
  const openMintModal = () => {
    setActiveTab("mint");
    setCreateTokenOpen(true);
  };
  
  // No hardcoded sample tokens - only use API data
  
  // Use the real token data from API with proper typing
  const tokensToDisplay: TokenData[] = combinedDrc20Tokens || [];
  
  // Calculate pagination
  const totalPages = Math.ceil(tokensToDisplay.length / tokensPerPage);
  const indexOfLastToken = currentPage * tokensPerPage;
  const indexOfFirstToken = indexOfLastToken - tokensPerPage;
  const currentTokens: TokenData[] = tokensToDisplay.slice(indexOfFirstToken, indexOfLastToken);

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3] dark:bg-black overflow-y-auto">
      {/* Back Button */}
      <div className="flex items-center p-2">
        <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="text-primary">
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
              onClick={() => updateExchangeRate()}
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
              Ð{walletLoading ? "0.000" : parseFloat(balance || "0").toFixed(3)}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground bg-amber-100/20 dark:bg-amber-950/40 text-black dark:text-amber-400 inline-block px-2 py-1 rounded-md">
              ${(parseFloat(balance || "0") * dogePrice).toFixed(2)} USD
            </p>
          </div>
        </div>

        {/* Send DRC-20 Button */}
        <Button
          variant="outline"
          className="w-full mb-4 border-[#E6C388] dark:border-primary doge-button-glow"
          onClick={() => setSendOpen(true)}
        >
          <Send className="mr-2 h-4 w-4" />
          Send DRC-20
        </Button>

        {/* Deploy and Mint Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button
            variant="outline"
            className="border-[#E6C388] dark:border-primary doge-button-glow"
            onClick={openDeployModal}
          >
            <Plus className="mr-2 h-4 w-4" />
            Deploy DRC-20
          </Button>
          <Button
            variant="outline"
            className="border-[#E6C388] dark:border-primary doge-button-glow"
            onClick={openMintModal}
          >
            <Upload className="mr-2 h-4 w-4" />
            Mint DRC-20
          </Button>
        </div>

        {/* Swap Button */}
        <Button
          variant="outline"
          className="w-full mb-4 rounded-full border-[#E6C388] dark:border-primary doge-button-glow"
        >
          Swap DRC-20
        </Button>

        {/* DRC-20/Dunes Navigation */}
        <div className="flex gap-2 mb-4">
          <span className="text-primary font-medium stable-gold-glow">DRC-20</span>
          <button
            className="text-black dark:text-primary/50 hover:text-primary transition-colors"
            onClick={() => navigate("/dunes")}
          >
            Dunes
          </button>
        </div>

        {/* Token List with Refresh Button */}
        <div className="space-y-2 bg-[#F5DEB3]/50 dark:bg-black p-4 rounded-lg">
          <div className="flex justify-between items-center p-4 border-b border-[#E6C388] dark:border-primary">
            <h2 className="font-semibold dark:text-amber-400 stable-gold-glow">Your DRC-20 Tokens</h2>
          </div>

          <div className="space-y-4 mt-4">
            {currentTokens.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-24 h-24 rounded-full bg-[#F5DEB3]/70 dark:bg-black/60 flex items-center justify-center mb-4">
                  <SiDogecoin className="w-16 h-16 text-primary stable-gold-glow" />
                </div>
                <h3 className="text-xl font-['CustomFont'] text-black dark:text-primary mb-2 stable-gold-glow">Much empty, very wow!</h3>
                <p className="text-sm text-black/70 dark:text-primary/70 max-w-xs">
                  You don't have any DRC-20 tokens yet. Deploy or mint some tokens to get started!
                </p>
              </div>
            ) : (
              currentTokens.map((token) => (
                <div 
                  key={token.ticker} 
                  className="flex items-center justify-between p-3 rounded-lg bg-[#F5DEB3]/60 dark:bg-black/90 border border-[#E6C388]/30 dark:border-primary/20 hover:border-primary/50 dark:hover:border-primary/40 cursor-pointer"
                  onClick={() => {
                    // Open detailed token view dialog
                    setSelectedTokenForDetails(token.ticker);
                    setTokenDetailsOpen(true);
                    fetchTokenDetails(token.ticker);
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#F5DEB3]/70 dark:bg-black/60 flex items-center justify-center border border-amber-400/30">
                      <SiDogecoin className="w-6 h-6 text-primary stable-gold-glow" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-1">
                        <h3 className="font-medium text-black dark:text-primary stable-gold-glow">{token.ticker.toUpperCase()}</h3>
                        {tokenMetadata[token.ticker]?.verified && (
                          <span className="text-xs font-medium bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300 px-1.5 py-0.5 rounded">
                            Verified
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm text-black dark:text-primary/70">
                          Total: {token.totalBalance || token.amount}
                        </p>
                        {token.transferable && (
                          <p className="text-xs text-black dark:text-primary/60">
                            Transferable: {token.transferable}
                          </p>
                        )}
                        {tokenMetadata[token.ticker]?.maxSupply && (
                          <p className="text-xs text-muted-foreground">
                            Supply: {tokenMetadata[token.ticker].maxSupply}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <div className="flex items-center space-x-1">
                      <p className="font-medium text-black dark:text-primary">DRC-20</p>
                      <CircleHelp 
                        className="h-4 w-4 text-primary/60 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://lookunary.com/drc-20/${token.ticker}`, '_blank');
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Click for details
                    </p>
                  </div>
                </div>
              ))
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

      {/* Create DRC20 Token Dialog */}
      <Dialog open={createTokenOpen} onOpenChange={setCreateTokenOpen}>
        <DialogContent className="sm:max-w-md p-0 bg-[#F5DEB3] dark:bg-[#322000] rounded-md max-h-[90vh] overflow-y-auto">
          <div className="relative">
            <h2 className="text-xl font-semibold p-5 pb-0 text-amber-900 dark:text-amber-100">
              {activeTab === "deploy" ? "Deploy DRC20 Token" : "Mint DRC20 Token"}
            </h2>

            {/* Tab Navigation */}
            <div className="flex mt-4">
              <Button
                variant="ghost"
                className={`flex-1 rounded-none border-b-2 ${activeTab === "deploy" ? "border-amber-500" : "border-transparent"}`}
                onClick={() => setActiveTab("deploy")}
              >
                <span className={activeTab === "deploy" ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-amber-600/70 dark:text-amber-400/50"}>Deploy</span>
              </Button>
              <Button
                variant="ghost"
                className={`flex-1 rounded-none border-b-2 ${activeTab === "mint" ? "border-amber-500" : "border-transparent"}`}
                onClick={() => setActiveTab("mint")}
              >
                <span className={activeTab === "mint" ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-amber-600/70 dark:text-amber-400/50"}>Mint</span>
              </Button>
              <CircleHelp
                className="h-5 w-5 text-amber-500 dark:text-amber-400 mr-5 mt-2 cursor-pointer"
                onClick={() => setShowHelp(true)}
              />
            </div>

            {/* Deploy DRC20 Tab */}
            {activeTab === "deploy" && (
              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="address" className="text-lg font-medium text-amber-900 dark:text-amber-400">Address</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Wallet Address",
                          description: "The Dogecoin address that will be used to deploy the DRC-20 token. This address must have sufficient funds to cover transaction fees.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Your Dogecoin wallet address that will be used to deploy the token</p>
                  <Input
                    id="address"
                    value={deployData.address || "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH"}
                    onChange={(e) => setDeployData({ ...deployData, address: e.target.value })}
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="ticker" className="text-lg font-medium text-amber-900 dark:text-amber-400">Ticker</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "DRC-20 Ticker",
                          description: "The ticker symbol for your token (e.g., DOGE, PEPE). This should be unique and usually 3-5 characters in uppercase. Once deployed, this cannot be changed.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">The unique identifier for your token, typically 3-5 uppercase letters</p>
                  <Input
                    id="ticker"
                    value={deployData.ticker}
                    onChange={(e) => setDeployData({ ...deployData, ticker: e.target.value })}
                    placeholder="e.g., DOGE"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="maxSupply" className="text-lg font-medium text-amber-900 dark:text-amber-400">Max Supply</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Maximum Supply",
                          description: "The total number of tokens that will ever exist. This sets a hard cap on your token and cannot be changed after deployment. Common values range from 1 million to 1 billion.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Total number of tokens that can ever exist (e.g., 21000000)</p>
                  <Input
                    id="maxSupply"
                    type="number"
                    value={deployData.maxSupply}
                    onChange={(e) => setDeployData({ ...deployData, maxSupply: e.target.value })}
                    placeholder="21000000"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="lim" className="text-lg font-medium text-amber-900 dark:text-amber-400">Mint Limit</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Mint Limit",
                          description: "The maximum number of tokens that can be minted in a single transaction. This helps control the minting rate and distribution of your token.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Maximum tokens that can be minted in one transaction</p>
                  <Input
                    id="lim"
                    type="number"
                    value={deployData.lim}
                    onChange={(e) => setDeployData({ ...deployData, lim: e.target.value })}
                    placeholder="1000"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>

                <Button
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white doge-button-glow"
                  onClick={handleDeploy}
                  disabled={loading || !deployData.ticker || !deployData.maxSupply}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deploying...
                    </>
                  ) : (
                    "Deploy DRC20"
                  )}
                </Button>
              </div>
            )}

            {/* Mint DRC20 Tab */}
            {activeTab === "mint" && (
              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="mintAddress" className="text-lg font-medium text-amber-900 dark:text-amber-400">Address</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Wallet Address",
                          description: "The Dogecoin address that will be used to mint tokens. This is your address and will be the recipient of the minted tokens.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Your wallet address that will receive the minted tokens</p>
                  <Input
                    id="mintAddress"
                    value={deployData.address || "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH"}
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                    readOnly
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="mintTicker" className="text-lg font-medium text-amber-900 dark:text-amber-400">Ticker</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Token Ticker",
                          description: "The ticker symbol of the DRC-20 token you want to mint. This must be an existing token that has already been deployed (e.g., DOGE, PEPE).",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">The exact ticker of the token you want to mint</p>
                  <Input
                    id="mintTicker"
                    value={mintData.ticker}
                    onChange={(e) => setMintData({ ...mintData, ticker: e.target.value })}
                    placeholder="e.g., DOGE"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="mintAmount" className="text-lg font-medium text-amber-900 dark:text-amber-400">Amount</Label>
                    <button 
                      type="button" 
                      className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                      onClick={() => {
                        toast({
                          title: "Mint Amount",
                          description: "The number of tokens you want to mint in this transaction. This value cannot exceed the mint limit set during token deployment, and the total supply can't exceed the max supply.",
                          duration: 8000,
                        });
                      }}
                    >
                      <CircleHelp className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Number of tokens to mint in this transaction</p>
                  <Input
                    id="mintAmount"
                    value={mintData.amount}
                    onChange={(e) => setMintData({ ...mintData, amount: e.target.value })}
                    placeholder="1000"
                    type="number"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
                  />
                </div>

                <Button
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white doge-button-glow"
                  onClick={handleMint}
                  disabled={loading || !mintData.ticker || !mintData.amount}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Minting...
                    </>
                  ) : (
                    "Mint DRC20"
                  )}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Help Dialog */}
      <Dialog open={showHelp} onOpenChange={setShowHelp}>
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="dark:text-primary text-xl font-bold text-center">DRC-20 Token Guide</DialogTitle>
            <DialogDescription className="dark:text-primary/70 text-center">
              Everything you need to know about DRC-20 tokens
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 p-2">
            <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
              <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-2 flex items-center">
                <Rocket className="mr-2 h-5 w-5" /> 
                What are DRC-20 Tokens?
              </h3>
              <p className="text-amber-800 dark:text-amber-300 text-sm">
                DRC-20 is a token standard for Dogecoin, similar to ERC-20 on Ethereum. These tokens live on the Dogecoin blockchain and can represent various digital assets, collectibles, or utilities.
              </p>
            </div>

            <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
              <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-2 flex items-center">
                <Ban className="mr-2 h-5 w-5" />
                Deploying Tokens
              </h3>
              <p className="text-amber-800 dark:text-amber-300 text-sm mb-2">
                When you deploy a new DRC-20 token, you're creating a unique token with these properties:
              </p>
              <ul className="list-disc pl-5 text-sm text-amber-800 dark:text-amber-300 space-y-1">
                <li><span className="font-semibold">Ticker:</span> Your token's unique ID (e.g., DOGE, PEPE)</li>
                <li><span className="font-semibold">Max Supply:</span> The total number of tokens that can ever exist</li>
                <li><span className="font-semibold">Mint Limit:</span> How many tokens can be minted in a single transaction</li>
              </ul>
            </div>

            <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
              <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-2 flex items-center">
                <CircleDollarSign className="mr-2 h-5 w-5" />
                Minting Tokens
              </h3>
              <p className="text-amber-800 dark:text-amber-300 text-sm mb-2">
                After deployment, tokens need to be minted to increase the circulating supply:
              </p>
              <ul className="list-disc pl-5 text-sm text-amber-800 dark:text-amber-300 space-y-1">
                <li>You can mint tokens up to the mint limit per transaction</li>
                <li>Total minted tokens cannot exceed the max supply</li>
                <li>Minting requires a small network fee to process the transaction</li>
                <li>Minted tokens will appear in your wallet after blockchain confirmation</li>
              </ul>
            </div>

            <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
              <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-2 flex items-center">
                <Send className="mr-2 h-5 w-5" />
                Sending Tokens
              </h3>
              <p className="text-amber-800 dark:text-amber-300 text-sm">
                You can transfer your DRC-20 tokens to any Dogecoin address. Make sure to specify the correct ticker, amount, and recipient address. You'll also need the UTXO (transaction ID) that contains your tokens.
              </p>
            </div>

            <div className="text-center text-amber-700 dark:text-amber-300 font-semibold mt-2">
              Such Documentation! Very Help! Wow! ✨
            </div>

            <Button
              onClick={() => setShowHelp(false)}
              variant="outline"
              className="w-full border-amber-500 text-amber-600 dark:border-amber-600 dark:text-amber-400 hover:bg-[#F8EED8] dark:hover:bg-[#483000] doge-button-glow"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Send Modal */}
      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="dark:text-primary text-xl font-bold">Send DRC-20 Tokens</DialogTitle>
            <DialogDescription className="dark:text-primary/70">
              Transfer your DRC-20 tokens to another wallet address
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 p-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendTicker" className="text-lg font-medium text-amber-900 dark:text-amber-400">Token Ticker</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Token Ticker",
                      description: "Enter the ticker symbol of the DRC-20 token you want to send (e.g., DOGE, PEPE). You must own these tokens in your wallet to send them.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">The ticker of the token you want to send</p>
              <Input
                id="sendTicker"
                value={sendData.ticker}
                onChange={(e) => setSendData({ ...sendData, ticker: e.target.value })}
                placeholder="e.g., DOGE"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendAmount" className="text-lg font-medium text-amber-900 dark:text-amber-400">Amount</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Token Amount",
                      description: "The quantity of tokens you want to send. You cannot send more tokens than you currently own in your wallet.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Number of tokens to transfer to the recipient</p>
              <Input
                id="sendAmount"
                value={sendData.amount}
                onChange={(e) => setSendData({ ...sendData, amount: e.target.value })}
                placeholder="100"
                type="number"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendAddress" className="text-lg font-medium text-amber-900 dark:text-amber-400">Recipient Address</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Recipient Address",
                      description: "Enter the Dogecoin wallet address of the person you're sending tokens to. Double-check this address as transactions cannot be reversed once sent.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">The wallet address that will receive the tokens</p>
              <Input
                id="sendAddress"
                value={sendData.toAddress}
                onChange={(e) => setSendData({ ...sendData, toAddress: e.target.value })}
                placeholder="DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendUtxo" className="text-lg font-medium text-amber-900 dark:text-amber-400">UTXO</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "UTXO Identifier",
                      description: "The Transaction ID (UTXO) that contains the tokens you want to send. This is the specific UTXO where your tokens are stored on the blockchain.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Transaction ID containing the tokens you want to send</p>
              <Input
                id="sendUtxo"
                value={sendData.utxo}
                onChange={(e) => setSendData({ ...sendData, utxo: e.target.value })}
                placeholder="Transaction ID..."
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <Button
              className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white p-6 text-lg font-bold mt-4 doge-button-glow"
              onClick={handleSend}
              disabled={loading || !sendData.ticker || !sendData.amount || !sendData.toAddress || !sendData.utxo}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending Tokens...
                </>
              ) : (
                "Send DRC-20 Tokens"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Token Details Dialog */}
      <Dialog open={tokenDetailsOpen} onOpenChange={setTokenDetailsOpen}>
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle className="dark:text-primary text-xl font-bold flex items-center gap-2">
              <SiDogecoin className="w-6 h-6 text-primary" />
              {selectedTokenForDetails.toUpperCase()} Token Details
            </DialogTitle>
            <DialogDescription className="dark:text-primary/70">
              Comprehensive token information from Ordifind explorer
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 p-2">
            {loadingTokenDetails ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-2 text-primary">Loading token details...</span>
              </div>
            ) : tokenDetailsData?.error ? (
              <div className="text-center py-8">
                <X className="w-12 h-12 text-red-500 mx-auto mb-2" />
                <p className="text-red-600 dark:text-red-400">
                  {tokenDetailsData.error}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Unable to fetch detailed information for this token
                </p>
              </div>
            ) : tokenDetailsData ? (
              <div className="space-y-4">
                {/* Current Token Data from Wallet */}
                <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
                  <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-3">
                    Your Holdings
                  </h3>
                  {(() => {
                    const token = tokensToDisplay.find(t => t.ticker === selectedTokenForDetails);
                    return token ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-amber-700 dark:text-amber-400">Total Amount</p>
                          <p className="font-medium text-amber-900 dark:text-amber-200">
                            {token.totalBalance || token.amount}
                          </p>
                        </div>
                        {token.transferable && (
                          <div>
                            <p className="text-sm text-amber-700 dark:text-amber-400">Transferable</p>
                            <p className="font-medium text-amber-900 dark:text-amber-200">
                              {token.transferable}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : null;
                  })()}
                </div>

                {/* Token Information */}
                <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
                  <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-3">
                    DRC-20 Token Information
                  </h3>
                  
                  {/* Show metadata if available, otherwise show basic info */}
                  {tokenDetailsData.metadata ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-amber-700 dark:text-amber-400">Ticker Symbol</p>
                        <p className="font-medium text-amber-900 dark:text-amber-200">
                          {selectedTokenForDetails.toUpperCase()}
                        </p>
                      </div>
                      
                      {/* Display any available metadata fields */}
                      {Object.entries(tokenDetailsData.metadata).map(([key, value]) => {
                        if (value && value !== null && key !== 'ticker') {
                          const displayKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                          return (
                            <div key={key}>
                              <p className="text-sm text-amber-700 dark:text-amber-400">{displayKey}</p>
                              <p className="font-medium text-amber-900 dark:text-amber-200 break-all">
                                {typeof value === 'string' && value.length > 30 ? 
                                  <span className="font-mono text-xs">{value}</span> : 
                                  String(value)
                                }
                              </p>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-amber-700 dark:text-amber-400">Ticker Symbol</p>
                        <p className="font-medium text-amber-900 dark:text-amber-200">
                          {selectedTokenForDetails.toUpperCase()}
                        </p>
                      </div>
                      
                      <div>
                        <p className="text-sm text-amber-700 dark:text-amber-400">Protocol</p>
                        <p className="font-medium text-amber-900 dark:text-amber-200">DRC-20</p>
                      </div>
                      
                      <div>
                        <p className="text-sm text-amber-700 dark:text-amber-400">Status</p>
                        <p className="font-medium text-amber-900 dark:text-amber-200">Active Token</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Data Source Info */}
                <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Token data retrieved from: {tokenDetailsData.source || 'Multiple sources'}
                    {tokenDetailsData.timestamp && (
                      <span className="ml-2">
                        • Updated: {new Date(tokenDetailsData.timestamp).toLocaleTimeString()}
                      </span>
                    )}
                  </p>
                </div>

                {/* External Link */}
                <div className="text-center">
                  <Button
                    variant="outline"
                    className="border-amber-500 text-amber-600 dark:border-amber-600 dark:text-amber-400 hover:bg-[#F8EED8] dark:hover:bg-[#483000] doge-button-glow"
                    onClick={() => {
                      window.open(`https://ordifind.com/token/${selectedTokenForDetails.toLowerCase()}`, '_blank');
                    }}
                  >
                    View on Ordifind Explorer
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No detailed information available</p>
              </div>
            )}

            <Button
              onClick={() => setTokenDetailsOpen(false)}
              variant="outline"
              className="w-full border-amber-500 text-amber-600 dark:border-amber-600 dark:text-amber-400 hover:bg-[#F8EED8] dark:hover:bg-[#483000] doge-button-glow"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}