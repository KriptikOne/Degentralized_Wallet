import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Send, Plus, Upload, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export default function DRC20() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [tokens, setTokens] = useState([]);

  // Deploy Modal State
  const [deployOpen, setDeployOpen] = useState(false);
  const [deployData, setDeployData] = useState({
    ticker: "",
    maxSupply: "",
    lim: "",
    decimals: ""
  });

  // Mint Modal State
  const [mintOpen, setMintOpen] = useState(false);
  const [mintData, setMintData] = useState({
    ticker: "",
    amount: ""
  });

  // Send Modal State
  const [sendOpen, setSendOpen] = useState(false);
  const [sendData, setSendData] = useState({
    ticker: "",
    amount: "",
    toAddress: "",
    utxo: ""
  });

  const handleDeploy = async () => {
    try {
      setLoading(true);
      const [commitTxId, revealTxId] = await snapService.deployDRC20({
        ticker: deployData.ticker,
        maxSupply: parseInt(deployData.maxSupply),
        lim: deployData.lim ? parseInt(deployData.lim) : undefined,
        decimals: deployData.decimals ? parseInt(deployData.decimals) : undefined
      });

      toast({
        title: "Success",
        description: `Token deployed! Commit TX: ${commitTxId.slice(0, 8)}..., Reveal TX: ${revealTxId.slice(0, 8)}...`,
      });
      setDeployOpen(false);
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
      setMintOpen(false);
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

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <div className="container p-4 mb-16">
        {/* Action Buttons */}
        <div className="space-y-4 mb-6">
          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => setSendOpen(true)}
          >
            <Send className="mr-2 h-4 w-4" />
            Send DRC-20
          </Button>

          <div className="grid grid-cols-2 gap-4">
            <Button 
              variant="outline"
              onClick={() => setDeployOpen(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Deploy DRC-20
            </Button>
            <Button 
              variant="outline"
              onClick={() => setMintOpen(true)}
            >
              <Upload className="mr-2 h-4 w-4" />
              Mint DRC-20
            </Button>
          </div>
        </div>

        {/* Token List */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Your DRC-20 Tokens</h2>
            <Button variant="ghost" size="sm" onClick={() => setLoading(true)}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {/* Placeholder token list */}
          <div className="space-y-2">
            {[
              { name: "DOGE", amount: "150", price: "Đ150.00", change: "+1.00%" },
              { name: "PEPE", amount: "200", price: "Đ4,300.00", change: "+3.45%" }
            ].map((token) => (
              <Card key={token.name} className="bg-background">
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <SiDogecoin className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">{token.name}</h3>
                      <p className="text-sm text-muted-foreground">{token.amount}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{token.price}</p>
                    <p className="text-sm text-green-500">{token.change}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Deploy Modal */}
      <Dialog open={deployOpen} onOpenChange={setDeployOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deploy New DRC-20 Token</DialogTitle>
            <DialogDescription>
              Create your own DRC-20 token on the Dogecoin network
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="ticker">Ticker Symbol</Label>
              <Input
                id="ticker"
                value={deployData.ticker}
                onChange={(e) => setDeployData({ ...deployData, ticker: e.target.value })}
                placeholder="e.g., DOGE"
              />
            </div>
            <div>
              <Label htmlFor="maxSupply">Maximum Supply</Label>
              <Input
                id="maxSupply"
                type="number"
                value={deployData.maxSupply}
                onChange={(e) => setDeployData({ ...deployData, maxSupply: e.target.value })}
                placeholder="e.g., 1000000"
              />
            </div>
            <div>
              <Label htmlFor="lim">Limit per Mint (Optional)</Label>
              <Input
                id="lim"
                type="number"
                value={deployData.lim}
                onChange={(e) => setDeployData({ ...deployData, lim: e.target.value })}
                placeholder="e.g., 1000"
              />
            </div>
            <div>
              <Label htmlFor="decimals">Decimals (Optional)</Label>
              <Input
                id="decimals"
                type="number"
                value={deployData.decimals}
                onChange={(e) => setDeployData({ ...deployData, decimals: e.target.value })}
                placeholder="e.g., 8"
              />
            </div>
            <Button 
              className="w-full" 
              onClick={handleDeploy}
              disabled={loading || !deployData.ticker || !deployData.maxSupply}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deploying...
                </>
              ) : (
                "Deploy Token"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Mint Modal */}
      <Dialog open={mintOpen} onOpenChange={setMintOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mint DRC-20 Tokens</DialogTitle>
            <DialogDescription>
              Mint new tokens for an existing DRC-20 contract
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="mintTicker">Token Ticker</Label>
              <Input
                id="mintTicker"
                value={mintData.ticker}
                onChange={(e) => setMintData({ ...mintData, ticker: e.target.value })}
                placeholder="e.g., DOGE"
              />
            </div>
            <div>
              <Label htmlFor="mintAmount">Amount</Label>
              <Input
                id="mintAmount"
                value={mintData.amount}
                onChange={(e) => setMintData({ ...mintData, amount: e.target.value })}
                placeholder="e.g., 1000"
              />
            </div>
            <Button 
              className="w-full" 
              onClick={handleMint}
              disabled={loading || !mintData.ticker || !mintData.amount}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Minting...
                </>
              ) : (
                "Mint Tokens"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Send Modal */}
      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send DRC-20 Tokens</DialogTitle>
            <DialogDescription>
              Transfer tokens to another address
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="sendTicker">Token Ticker</Label>
              <Input
                id="sendTicker"
                value={sendData.ticker}
                onChange={(e) => setSendData({ ...sendData, ticker: e.target.value })}
                placeholder="e.g., DOGE"
              />
            </div>
            <div>
              <Label htmlFor="sendAmount">Amount</Label>
              <Input
                id="sendAmount"
                value={sendData.amount}
                onChange={(e) => setSendData({ ...sendData, amount: e.target.value })}
                placeholder="e.g., 100"
              />
            </div>
            <div>
              <Label htmlFor="sendAddress">Recipient Address</Label>
              <Input
                id="sendAddress"
                value={sendData.toAddress}
                onChange={(e) => setSendData({ ...sendData, toAddress: e.target.value })}
                placeholder="D..."
              />
            </div>
            <div>
              <Label htmlFor="sendUtxo">UTXO</Label>
              <Input
                id="sendUtxo"
                value={sendData.utxo}
                onChange={(e) => setSendData({ ...sendData, utxo: e.target.value })}
                placeholder="Transaction ID..."
              />
            </div>
            <Button 
              className="w-full" 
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