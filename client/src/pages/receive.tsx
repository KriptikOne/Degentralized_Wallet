import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Copy, QrCode } from "lucide-react";
import { secureStorage } from "@/lib/secure-storage";
import { SiDogecoin } from "react-icons/si";

export default function Receive() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [walletAddress, setWalletAddress] = useState("");
  const [wallet, setWallet] = useState<any>(null);
  
  // Load wallet on component mount
  useEffect(() => {
    const walletId = secureStorage.getCurrentWallet();
    if (walletId) {
      const wallets = secureStorage.getWallets();
      const currentWallet = wallets.find(w => w.id === walletId);
      if (currentWallet) {
        setWallet(currentWallet);
        setWalletAddress(currentWallet.address);
      }
    }
  }, []);

  // Copy wallet address to clipboard
  const handleCopyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    toast({
      title: "Address copied",
      description: "Wallet address copied to clipboard",
    });
  };

  return (
    <div className="container max-w-md py-6 px-4">
      <div className="flex items-center mb-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => navigate("/")}
          className="mr-auto p-0 h-auto"
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-xl font-bold text-center flex-1 pr-6">Receive Doge</h1>
      </div>
      
      <Card className="shadow-md mb-6 overflow-hidden border-0">
        <CardHeader className="bg-gradient-to-r from-amber-500 to-orange-500 pb-12">
          <div className="flex justify-center">
            <SiDogecoin className="text-white h-16 w-16" />
          </div>
        </CardHeader>
        <CardContent className="pt-0 relative">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg mx-auto -mt-10 max-w-[90%] relative border border-amber-200 dark:border-gray-700">
            <div className="flex justify-center mb-4">
              {/* This would be a real QR code in a production app */}
              <div className="h-52 w-52 bg-white dark:bg-black rounded-lg p-4 flex items-center justify-center">
                <QrCode className="h-full w-full text-black dark:text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wallet-address" className="text-sm text-muted-foreground">Your Wallet Address</Label>
              <div className="flex items-center">
                <Input 
                  id="wallet-address"
                  value={walletAddress} 
                  readOnly
                  className="pr-10 font-mono text-sm"
                />
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleCopyAddress}
                  className="absolute right-7"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <div className="space-y-4">
        <Card>
          <CardContent className="p-4">
            <div className="space-y-3">
              <CardTitle className="text-base">Share your address</CardTitle>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="justify-start">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4"><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
                  Email
                </Button>
                <Button variant="outline" className="justify-start">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                  Copy Link
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="space-y-3">
              <CardTitle className="text-base">Request a specific amount</CardTitle>
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (DOGE)</Label>
                <Input id="amount" type="number" placeholder="Enter amount" />
              </div>
              <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                Generate Request
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}