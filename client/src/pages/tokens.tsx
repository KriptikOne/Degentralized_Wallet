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

  // Use wallet context for balance
  const { balance, isLoading: walletLoading } = useWallet();
  
  // Use exchange rate service
  const { rate: dogePrice, isLoading: isExchangeRateLoading } = useExchangeRate();
  
  // Get DRC-20 balance
  const { data: balances, isLoading, refetch } = useQuery({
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
  
  // Get list of DRC-20 tokens
  const { data: drc20Tokens, isLoading: isLoadingTokens, refetch: refetchTokens } = useQuery({
    queryKey: ['drc20-tokens'],
    queryFn: async () => {
      try {
        // In a real implementation, this would fetch actual tokens
        // Since the snap doesn't have this method, we'll return an empty array
        return [];
      } catch (error) {
        console.error('Failed to fetch DRC-20 tokens:', error);
        return [];
      }
    }
  });

  // Handle refreshing balances and tokens
  const handleRefreshBalance = async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchTokens()]);
    setRefreshing(false);
    toast({
      title: "Updated",
      description: "Your token balances have been refreshed",
    });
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
      await Promise.all([refetch(), refetchTokens()]);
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
      await Promise.all([refetch(), refetchTokens()]);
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
      await Promise.all([refetch(), refetchTokens()]);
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
  
  // Sample token data with more tokens to demonstrate pagination
  const tokenData = [
    { name: "Dogecoin", amount: "150", price: "Đ150.00", change: "-1.00%" },
    { name: "DOGI", amount: "200", price: "Đ4,300.00", change: "+3.45%" },
    { name: "DOGX", amount: "4,506", price: "Đ1,200.56", change: "-7.05%" },
    { name: "PEPE", amount: "0", price: "Đ560.98", change: "+2.50%" },
    { name: "WONKY", amount: "35", price: "Đ8,420.69", change: "+14.20%" },
    { name: "DUNES", amount: "3", price: "Đ12,400.00", change: "+22.50%" },
    { name: "PZUKI", amount: "42", price: "Đ280.86", change: "+1.50%" },
    { name: "CHEEMS", amount: "750", price: "Đ490.00", change: "-3.70%" },
    { name: "HUSKY", amount: "175", price: "Đ245.50", change: "+0.25%" },
    { name: "TOBI", amount: "1,200", price: "Đ63.45", change: "-2.30%" },
    { name: "DOGE20", amount: "20,000", price: "Đ15.25", change: "+4.20%" },
    { name: "SHIBB", amount: "50,000", price: "Đ0.0089", change: "-1.50%" },
    { name: "PUPS", amount: "2,500", price: "Đ120.35", change: "+8.70%" },
    { name: "BARK", amount: "8,350", price: "Đ42.00", change: "+1.05%" },
    { name: "SHIBE", amount: "1,475", price: "Đ320.80", change: "-5.30%" },
    { name: "COIN", amount: "950", price: "Đ73.60", change: "+2.75%" },
    { name: "HODL", amount: "600", price: "Đ185.40", change: "+0.90%" },
    { name: "WOOF", amount: "3,200", price: "Đ17.25", change: "-0.50%" },
    { name: "MOON", amount: "1,000", price: "Đ520.10", change: "+15.30%" },
    { name: "DEXT", amount: "5,600", price: "Đ8.75", change: "+0.25%" },
    { name: "TOSA", amount: "875", price: "Đ135.60", change: "-2.10%" },
    { name: "AKITA", amount: "2,100", price: "Đ72.35", change: "+3.80%" },
    { name: "ELON", amount: "15,000", price: "Đ1.25", change: "+0.75%" },
    { name: "FLOKI", amount: "4,200", price: "Đ35.80", change: "+5.60%" },
    { name: "SAMO", amount: "750", price: "Đ260.45", change: "-1.20%" },
    { name: "HOGE", amount: "9,800", price: "Đ4.50", change: "+0.30%" },
    { name: "CORGI", amount: "1,600", price: "Đ95.20", change: "+2.40%" },
    { name: "KISHU", amount: "25,000", price: "Đ0.85", change: "-0.15%" },
    { name: "SHIBX", amount: "7,500", price: "Đ6.30", change: "+1.10%" },
    { name: "BABYD", amount: "12,000", price: "Đ3.75", change: "-0.90%" }
  ];
  
  // Use the real token data if available, otherwise use the sample data
  const tokensToDisplay = drc20Tokens && drc20Tokens.length > 0 ? drc20Tokens : (isLoadingTokens ? [] : tokenData);
  
  // Calculate pagination
  const totalPages = Math.ceil(tokensToDisplay.length / tokensPerPage);
  const indexOfLastToken = currentPage * tokensPerPage;
  const indexOfFirstToken = indexOfLastToken - tokensPerPage;
  const currentTokens = tokensToDisplay.slice(indexOfFirstToken, indexOfLastToken);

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
        <div className="text-center mb-6 bg-[#F5DEB3] dark:bg-black p-4 rounded-lg relative">
          <h1 className="text-4xl font-bold mb-1 dark:text-primary font-['CustomFont']">
            {isLoading ? "Loading..." : `Đ${balances || "0.00"}`}
          </h1>
          <p className="text-muted-foreground">${(parseFloat(balances || "0") * dogePrice).toFixed(2)}</p>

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

        {/* Send DRC-20 Button */}
        <Button
          variant="outline"
          className="w-full mb-4 border-[#E6C388] dark:border-primary"
          onClick={() => setSendOpen(true)}
        >
          <Send className="mr-2 h-4 w-4" />
          Send DRC-20
        </Button>

        {/* Deploy and Mint Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button
            variant="outline"
            className="border-[#E6C388] dark:border-primary"
            onClick={openDeployModal}
          >
            <Plus className="mr-2 h-4 w-4" />
            Deploy DRC-20
          </Button>
          <Button
            variant="outline"
            className="border-[#E6C388] dark:border-primary"
            onClick={openMintModal}
          >
            <Upload className="mr-2 h-4 w-4" />
            Mint DRC-20
          </Button>
        </div>

        {/* Swap Button */}
        <Button
          variant="outline"
          className="w-full mb-4 rounded-full border-[#E6C388] dark:border-primary"
        >
          Swap DRC-20
        </Button>

        {/* DRC-20/Dunes Navigation */}
        <div className="flex gap-2 mb-4">
          <span className="text-primary font-medium">DRC-20</span>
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
            <h2 className="font-semibold dark:text-amber-400">Your DRC-20 Tokens</h2>
          </div>

          <div className="space-y-4 mt-4">
            {currentTokens.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-24 h-24 rounded-full bg-[#F5DEB3]/70 dark:bg-black/60 flex items-center justify-center mb-4">
                  <SiDogecoin className="w-16 h-16 text-primary animate-pulse" />
                </div>
                <h3 className="text-xl font-['CustomFont'] text-black dark:text-primary mb-2">Much empty, very wow!</h3>
                <p className="text-sm text-black/70 dark:text-primary/70 max-w-xs">
                  You don't have any DRC-20 tokens yet. Deploy or mint some tokens to get started!
                </p>
              </div>
            ) : (
              currentTokens.map((token) => (
                <div key={token.name} className="flex items-center justify-between p-3 rounded-lg bg-[#F5DEB3]/60 dark:bg-black/90 border border-[#E6C388]/30 dark:border-primary/20">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#F5DEB3]/70 dark:bg-black/60 flex items-center justify-center">
                      <SiDogecoin className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium text-black dark:text-primary">{token.name}</h3>
                      <p className="text-sm text-black dark:text-primary/70">{token.amount}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-black dark:text-primary font-['CustomFont']">{token.price}</p>
                    <p className="text-sm text-muted-foreground">
                      ${(parseFloat(token.price.replace("Đ", "").replace(",", "")) * dogePrice).toFixed(2)}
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
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white"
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
                  className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white"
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
              className="w-full border-amber-500 text-amber-600 dark:border-amber-600 dark:text-amber-400 hover:bg-[#F8EED8] dark:hover:bg-[#483000]"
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
              className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white p-6 text-lg font-bold mt-4"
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
    </div>
  );
}