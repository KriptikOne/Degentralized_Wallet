import { Card } from "@/components/ui/card";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Send, Download, Plus, Upload, Rocket } from "lucide-react";
import { snapService } from "@/lib/snap-service";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Tokens() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [tokenForm, setTokenForm] = useState({
    ticker: "",
    amount: "",
    toAddress: "",
    maxSupply: "",
    limit: "",
    decimals: ""
  });

  const handleMintDRC20 = async () => {
    setIsLoading(true);
    try {
      const txId = await snapService.mintDRC20(
        tokenForm.ticker,
        tokenForm.amount
      );
      toast({
        title: "Success",
        description: `Transaction sent! TX ID: ${txId}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to mint token",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendDRC20 = async () => {
    setIsLoading(true);
    try {
      const txId = await snapService.sendDRC20(
        tokenForm.ticker,
        tokenForm.toAddress,
        tokenForm.amount
      );
      toast({
        title: "Success",
        description: `Transaction sent! TX ID: ${txId}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to send token",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeployDRC20 = async () => {
    setIsLoading(true);
    try {
      const [commitTxId, revealTxId] = await snapService.deployDRC20(
        tokenForm.ticker,
        Number(tokenForm.maxSupply),
        Number(tokenForm.limit),
        Number(tokenForm.decimals)
      );
      toast({
        title: "Success",
        description: `Token deployed! Commit TX: ${commitTxId}, Reveal TX: ${revealTxId}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to deploy token",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMintDune = async () => {
    setIsLoading(true);
    try {
      const txId = await snapService.mintDune(
        tokenForm.ticker,
        tokenForm.amount,
        tokenForm.toAddress
      );
      toast({
        title: "Success",
        description: `Dune minted! TX ID: ${txId}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to mint Dune",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDune = async () => {
    setIsLoading(true);
    try {
      const txId = await snapService.openDune({
        tick: tokenForm.ticker,
        symbol: tokenForm.ticker,
        limit: tokenForm.limit,
        divisibility: "0",
        cap: tokenForm.maxSupply,
        heightStart: "0",
        heightEnd: "0",
        offsetStart: "0",
        offsetEnd: "0",
        premine: "0",
        turbo: false,
        openMint: true
      });
      toast({
        title: "Success",
        description: `Dune opened! TX ID: ${txId}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to open Dune",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const tokens = [
    { name: "WHO•LET•THE•", amount: "$782.2K", value: "Đ150.00", change: "+1.00%" },
    { name: "DEPT•OF•GOVT", amount: "$427", value: "Đ4,300.00", change: "+3.45%" },
    { name: "PEPE•THE•FROG", amount: "$4.01K", value: "Đ1,200.56", change: "+7.05%" },
    { name: "DONT•FADE•THE", amount: "$895", value: "Đ560.98", change: "+2.50%" }
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 container p-4 space-y-4 mb-16">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold">Đ4,164.29</h1>
          <p className="text-red-500">↓ Đ846.38</p>
        </div>

        <div className="flex flex-wrap justify-center gap-4 mb-8">
          {/* DRC-20 Action Buttons */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Send className="mr-2 h-4 w-4" />
                Send DRC-20
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Send DRC-20 Token</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Ticker</Label>
                  <Input
                    value={tokenForm.ticker}
                    onChange={(e) => setTokenForm({...tokenForm, ticker: e.target.value})}
                    placeholder="Token ticker (e.g. DOGI)"
                  />
                </div>
                <div>
                  <Label>Amount</Label>
                  <Input
                    value={tokenForm.amount}
                    onChange={(e) => setTokenForm({...tokenForm, amount: e.target.value})}
                    placeholder="Amount to send"
                  />
                </div>
                <div>
                  <Label>Recipient Address</Label>
                  <Input
                    value={tokenForm.toAddress}
                    onChange={(e) => setTokenForm({...tokenForm, toAddress: e.target.value})}
                    placeholder="Dogecoin address"
                  />
                </div>
                <Button 
                  className="w-full"
                  onClick={handleSendDRC20}
                  disabled={isLoading}
                >
                  Send Token
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Deploy DRC-20
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Deploy New DRC-20 Token</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Ticker</Label>
                  <Input
                    value={tokenForm.ticker}
                    onChange={(e) => setTokenForm({...tokenForm, ticker: e.target.value})}
                    placeholder="Token ticker"
                  />
                </div>
                <div>
                  <Label>Max Supply</Label>
                  <Input
                    value={tokenForm.maxSupply}
                    onChange={(e) => setTokenForm({...tokenForm, maxSupply: e.target.value})}
                    placeholder="Maximum token supply"
                    type="number"
                  />
                </div>
                <div>
                  <Label>Limit Per Mint</Label>
                  <Input
                    value={tokenForm.limit}
                    onChange={(e) => setTokenForm({...tokenForm, limit: e.target.value})}
                    placeholder="Limit per mint"
                    type="number"
                  />
                </div>
                <div>
                  <Label>Decimals</Label>
                  <Input
                    value={tokenForm.decimals}
                    onChange={(e) => setTokenForm({...tokenForm, decimals: e.target.value})}
                    placeholder="Number of decimals"
                    type="number"
                  />
                </div>
                <Button 
                  className="w-full"
                  onClick={handleDeployDRC20}
                  disabled={isLoading}
                >
                  Deploy Token
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="mr-2 h-4 w-4" />
                Mint DRC-20
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Mint DRC-20 Token</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Ticker</Label>
                  <Input
                    value={tokenForm.ticker}
                    onChange={(e) => setTokenForm({...tokenForm, ticker: e.target.value})}
                    placeholder="Token ticker"
                  />
                </div>
                <div>
                  <Label>Amount</Label>
                  <Input
                    value={tokenForm.amount}
                    onChange={(e) => setTokenForm({...tokenForm, amount: e.target.value})}
                    placeholder="Amount to mint"
                  />
                </div>
                <Button 
                  className="w-full"
                  onClick={handleMintDRC20}
                  disabled={isLoading}
                >
                  Mint Token
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Dunes Action Buttons */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Send className="mr-2 h-4 w-4" />
                Send Dunes
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Send Dunes</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Dune ID</Label>
                  <Input
                    value={tokenForm.ticker}
                    onChange={(e) => setTokenForm({...tokenForm, ticker: e.target.value})}
                    placeholder="Dune identifier"
                  />
                </div>
                <div>
                  <Label>Amount</Label>
                  <Input
                    value={tokenForm.amount}
                    onChange={(e) => setTokenForm({...tokenForm, amount: e.target.value})}
                    placeholder="Amount to send"
                  />
                </div>
                <div>
                  <Label>Recipient Address</Label>
                  <Input
                    value={tokenForm.toAddress}
                    onChange={(e) => setTokenForm({...tokenForm, toAddress: e.target.value})}
                    placeholder="Dogecoin address"
                  />
                </div>
                <Button 
                  className="w-full"
                  onClick={() => snapService.mintDune(tokenForm.ticker, tokenForm.amount, tokenForm.toAddress)}
                  disabled={isLoading}
                >
                  Send Dunes
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="mr-2 h-4 w-4" />
                Mint Dunes
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Mint Dunes</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Dune ID</Label>
                  <Input
                    value={tokenForm.ticker}
                    onChange={(e) => setTokenForm({...tokenForm, ticker: e.target.value})}
                    placeholder="Dune identifier"
                  />
                </div>
                <div>
                  <Label>Amount</Label>
                  <Input
                    value={tokenForm.amount}
                    onChange={(e) => setTokenForm({...tokenForm, amount: e.target.value})}
                    placeholder="Amount to mint"
                  />
                </div>
                <div>
                  <Label>Receiver Address</Label>
                  <Input
                    value={tokenForm.toAddress}
                    onChange={(e) => setTokenForm({...tokenForm, toAddress: e.target.value})}
                    placeholder="Receiver address"
                  />
                </div>
                <Button 
                  className="w-full"
                  onClick={handleMintDune}
                  disabled={isLoading}
                >
                  Mint Dunes
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Rocket className="mr-2 h-4 w-4" />
                Deploy Dunes
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Deploy New Dunes</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Ticker</Label>
                  <Input
                    value={tokenForm.ticker}
                    onChange={(e) => setTokenForm({...tokenForm, ticker: e.target.value})}
                    placeholder="Dune ticker"
                  />
                </div>
                <div>
                  <Label>Max Supply</Label>
                  <Input
                    value={tokenForm.maxSupply}
                    onChange={(e) => setTokenForm({...tokenForm, maxSupply: e.target.value})}
                    placeholder="Maximum supply"
                    type="number"
                  />
                </div>
                <div>
                  <Label>Limit Per Mint</Label>
                  <Input
                    value={tokenForm.limit}
                    onChange={(e) => setTokenForm({...tokenForm, limit: e.target.value})}
                    placeholder="Limit per mint"
                    type="number"
                  />
                </div>
                <Button 
                  className="w-full"
                  onClick={handleOpenDune}
                  disabled={isLoading}
                >
                  Deploy Dunes
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button variant="outline" className="rounded-full border-2 border-primary">
            Swap DRC-20
          </Button>
        </div>

        <div className="flex space-x-4 border-b pb-2 mb-4">
          <button className="text-primary border-b-2 border-primary">DRC-20</button>
          <button className="text-muted-foreground">Dunes</button>
        </div>

        <div className="space-y-4">
          {tokens.map((token) => (
            <div key={token.name} className="flex items-center justify-between p-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <SiDogecoin className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">{token.name}</h3>
                  <p className="text-sm text-muted-foreground">{token.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold">{token.value}</p>
                <p className="text-sm text-green-500">{token.change}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation Bar - Only Home Button */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}