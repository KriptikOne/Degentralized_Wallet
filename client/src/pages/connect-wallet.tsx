import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMetaMaskSnap } from "@/hooks/use-metamask-snap";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { AlertTriangle, Download, Loader2, Wallet } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";
import { SiMetamask, SiWalletconnect, SiDogecoin } from "react-icons/si";

export default function ConnectWallet() {
  const { isConnected: isMetaMaskConnected, isInstalled, error: metamaskError, isInitializing, connectSnap, disconnectSnap } = useMetaMaskSnap();
  const { connectWallet, disconnectWallet, isConnected: isWalletConnected, error: walletConnectError } = useWalletConnect();
  const [seedPhrase, setSeedPhrase] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();

  const handleImportWallet = async () => {
    if (!seedPhrase.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid seed phrase",
        variant: "destructive",
      });
      return;
    }

    setIsImporting(true);
    try {
      await snapService.importWallet(seedPhrase.trim());
      const address = await snapService.getAddress();
      toast({
        title: "Success",
        description: `Wallet imported successfully! Address: ${address}`,
      });
      setSeedPhrase("");
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to import wallet",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-6 w-6" />
            Connect Your Wallet
          </CardTitle>
          <CardDescription>
            Choose your preferred wallet to connect
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* MetaMask Section */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <SiMetamask className="h-5 w-5" />
              MetaMask
            </h3>
            {metamaskError && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {metamaskError}
              </div>
            )}
            <Button
              className="w-full"
              onClick={isMetaMaskConnected ? disconnectSnap : connectSnap}
              disabled={isInitializing}
            >
              {isInitializing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Initializing MetaMask...
                </>
              ) : isMetaMaskConnected ? (
                "Disconnect MetaMask"
              ) : !isInstalled && !metamaskError ? (
                "Connect MetaMask"
              ) : (
                <>
                  {metamaskError ? "Retry Connection" : "Connect MetaMask"}
                </>
              )}
            </Button>
          </div>

          {/* WalletConnect Section */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <SiWalletconnect className="h-5 w-5" />
              Other Wallets
            </h3>
            {walletConnectError && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {walletConnectError}
              </div>
            )}
            <Button
              className="w-full"
              variant="outline"
              onClick={() => isWalletConnected ? disconnectWallet() : connectWallet()}
            >
              {isWalletConnected ? "Disconnect Wallet" : "Connect with WalletConnect"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {(isMetaMaskConnected || isWalletConnected) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SiDogecoin className="h-6 w-6" />
              Import Existing Wallet
            </CardTitle>
            <CardDescription>
              Import your existing Dogecoin wallet using your seed phrase
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="text"
              placeholder="Enter your seed phrase"
              value={seedPhrase}
              onChange={(e) => setSeedPhrase(e.target.value)}
            />
            <Button 
              className="w-full"
              onClick={handleImportWallet}
              disabled={isImporting || !seedPhrase.trim()}
            >
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                "Import Wallet"
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}