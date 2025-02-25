import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload, Home, CircleHelp, X, Loader2, RefreshCw, ArrowLeft } from "lucide-react";
import { snapService } from "@/lib/snap-service";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

  // Handle refreshing balances
  const handleRefreshBalance = async () => {
    setRefreshing(true);
    await refetch();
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

  return (
    <div className="flex flex-col min-h-screen bg-[#F5DEB3] dark:bg-black">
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
          <h1 className="text-4xl font-bold mb-1 dark:text-primary">
            {isLoading ? "Loading..." : `Đ${balances || "0.00"}`}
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
            {[
              { name: "Dogecoin", amount: "150", price: "Đ150.00", change: "-1.00%", bgColor: "bg-amber-50 dark:bg-amber-950/30" },
              { name: "DOGI", amount: "200", price: "Đ4,300.00", change: "+3.45%", bgColor: "bg-yellow-50 dark:bg-yellow-950/30" },
              { name: "DOGX", amount: "4,506", price: "Đ1,200.56", change: "-7.05%", bgColor: "bg-orange-50 dark:bg-orange-950/30" },
              { name: "PEPE", amount: "0", price: "Đ560.98", change: "+2.50%", bgColor: "bg-green-50 dark:bg-green-950/30" }
            ].map((token) => (
              <div key={token.name} className={`flex items-center justify-between p-3 rounded-lg ${token.bgColor} border border-[#E6C388]/30 dark:border-primary/20`}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center">
                    <SiDogecoin className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-black dark:text-primary">{token.name}</h3>
                    <p className="text-sm text-black dark:text-primary/70">{token.amount}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-black dark:text-primary">{token.price}</p>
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
      </div>

      {/* Create DRC20 Token Dialog */}
      <Dialog open={createTokenOpen} onOpenChange={setCreateTokenOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-[#F5DEB3] dark:bg-[#322000] rounded-md">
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
                  <Label htmlFor="address" className="dark:text-primary">Address</Label>
                  <Input
                    id="address"
                    value={deployData.address || "D5KBUgH7KiZQPaSUhvoQY5DVraWKn345su"}
                    onChange={(e) => setDeployData({ ...deployData, address: e.target.value })}
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ticker" className="dark:text-primary">Ticker</Label>
                  <Input
                    id="ticker"
                    value={deployData.ticker}
                    onChange={(e) => setDeployData({ ...deployData, ticker: e.target.value })}
                    placeholder="e.g., DOGE"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="maxSupply" className="dark:text-primary">Max Supply</Label>
                  <Input
                    id="maxSupply"
                    type="number"
                    value={deployData.maxSupply}
                    onChange={(e) => setDeployData({ ...deployData, maxSupply: e.target.value })}
                    placeholder="e.g., 21000000"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lim" className="dark:text-primary">Mint Limit</Label>
                  <Input
                    id="lim"
                    type="number"
                    value={deployData.lim}
                    onChange={(e) => setDeployData({ ...deployData, lim: e.target.value })}
                    placeholder="e.g., 1000"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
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
                  <Label htmlFor="mintAddress" className="dark:text-primary">Address</Label>
                  <Input
                    id="mintAddress"
                    value={deployData.address || "D5KBUgH7KiZQPaSUhvoQY5DVraWKn345su"}
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                    readOnly
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mintTicker" className="dark:text-primary">Ticker</Label>
                  <Input
                    id="mintTicker"
                    value={mintData.ticker}
                    onChange={(e) => setMintData({ ...mintData, ticker: e.target.value })}
                    placeholder="e.g., DOGE"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mintAmount" className="dark:text-primary">Amount</Label>
                  <Input
                    id="mintAmount"
                    value={mintData.amount}
                    onChange={(e) => setMintData({ ...mintData, amount: e.target.value })}
                    placeholder="e.g., 1000"
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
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
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-w-md">
          <div className="space-y-4">
            <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
              <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-2">🐕 Much Deploy! Very Token!</h3>
              <div className="bg-[#F5DEB3] dark:bg-[#322000] p-3 rounded font-mono text-sm text-amber-800 dark:text-amber-200">
                node . drc-20 deploy<br />
                D5KBUgH7KiZQPaSUhvoQY5DVraWKn345su 'DCAC'<br />
                100000000 100000000
                <div className="mt-2 text-amber-700 dark:text-amber-300 italic">wow! such deployment! many tokens!</div>
              </div>
            </div>

            <div className="bg-[#F8EED8] dark:bg-[#483000] p-4 rounded-lg border border-amber-200 dark:border-amber-700">
              <h3 className="text-amber-800 dark:text-amber-200 font-bold text-lg mb-2">🚀 Very Mint! So Money!</h3>
              <div className="bg-[#F5DEB3] dark:bg-[#322000] p-3 rounded font-mono text-sm text-amber-800 dark:text-amber-200">
                node . drc-20 mint<br />
                D5KBUgH7KiZQPaSUhvoQY5DVraWKn345su DCAC<br />
                100000000
                <div className="mt-2 text-amber-700 dark:text-amber-300 italic">to the moon! much minting!</div>
              </div>
            </div>

            <div className="text-center text-amber-700 dark:text-amber-300 font-semibold">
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
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000]">
          <DialogHeader>
            <DialogTitle className="dark:text-primary">Send DRC-20 Tokens</DialogTitle>
            <DialogDescription className="dark:text-primary/70">
              Transfer tokens to another address
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="sendTicker" className="dark:text-primary">Token Ticker</Label>
              <Input
                id="sendTicker"
                value={sendData.ticker}
                onChange={(e) => setSendData({ ...sendData, ticker: e.target.value })}
                placeholder="e.g., DOGE"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
              />
            </div>
            <div>
              <Label htmlFor="sendAmount" className="dark:text-primary">Amount</Label>
              <Input
                id="sendAmount"
                value={sendData.amount}
                onChange={(e) => setSendData({ ...sendData, amount: e.target.value })}
                placeholder="e.g., 100"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
              />
            </div>
            <div>
              <Label htmlFor="sendAddress" className="dark:text-primary">Recipient Address</Label>
              <Input
                id="sendAddress"
                value={sendData.toAddress}
                onChange={(e) => setSendData({ ...sendData, toAddress: e.target.value })}
                placeholder="D..."
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
              />
            </div>
            <div>
              <Label htmlFor="sendUtxo" className="dark:text-primary">UTXO</Label>
              <Input
                id="sendUtxo"
                value={sendData.utxo}
                onChange={(e) => setSendData({ ...sendData, utxo: e.target.value })}
                placeholder="Transaction ID..."
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700"
              />
            </div>
            <Button
              className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white"
              onClick={handleSend}
              disabled={loading || !sendData.ticker || !sendData.amount || !sendData.toAddress || !sendData.utxo}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Tokens"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}