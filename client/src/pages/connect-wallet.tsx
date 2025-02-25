import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMetaMaskSnap } from "@/hooks/use-metamask-snap";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { AlertTriangle, Download, Loader2, Wallet } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";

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
              {/* MetaMask SVG Icon */}
              <svg viewBox="0 0 35 33" className="h-6 w-6 fill-current">
                <path d="M32.9582 1l-13.1341 9.7183 2.4424-5.72731L32.9582 1z" fill="#E17726"/>
                <path d="M2.24432 1l13.1341 9.7183-2.4424-5.72731L2.24432 1z" fill="#E27625"/>
                <path d="M28.2021 23.6914l-3.4006 5.0513 7.2843 2.0017 2.0841-7.0736-5.9678-.0206z" fill="#E27625"/>
                <path d="M1.86322 23.6914l5.9678-.0206-2.0841 7.0736-7.28427-2.0017 3.40057-5.0513z" fill="#E27625"/>
                <path d="M15.4350 13.8487l-2.1799 3.2934 7.7443.3515-.4076-8.3936-5.1568 4.7487z" fill="#E27625"/>
                <path d="M19.7647 13.8487l-5.1568-4.7487-.4076 8.3936 7.7443-.3515-2.1799-3.2934z" fill="#E27625"/>
              </svg>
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
              {/* WalletConnect SVG Icon */}
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                <path d="M6.342 9.82c2.733-2.66 7.157-2.66 9.89 0l.33.32a.35.35 0 010 .51l-1.126 1.095a.187.187 0 01-.26 0l-.452-.44c-1.907-1.853-5.003-1.853-6.91 0l-.484.47a.187.187 0 01-.26 0L5.944 10.73a.35.35 0 010-.51l.398-.4zm12.213 2.277l1.002.974a.35.35 0 010 .51l-4.519 4.392a.37.37 0 01-.513 0L11.044 14.6a.093.093 0 00-.13 0l-3.481 3.383a.37.37 0 01-.513 0L2.4 13.581a.35.35 0 010-.51l1.002-.974a.37.37 0 01.513 0l3.482 3.383a.093.093 0 00.13 0l3.481-3.383a.37.37 0 01.513 0l3.482 3.383a.093.093 0 00.13 0l3.482-3.383a.37.37 0 01.513 0z"/>
              </svg>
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
              {/* Dogecoin SVG Icon */}
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current text-[#BA9F33]">
                <path d="M12 0C5.374 0 0 5.374 0 12s5.374 12 12 12 12-5.374 12-12S18.626 0 12 0zm1.982 16.796h-2.463v2.464h-1.982v-2.464H7.074v-1.982h2.463v-1.982h-2.463v-1.982h2.463V8.386h1.982v2.464h2.463v1.982h-2.463v1.982h2.463v1.982z"/>
              </svg>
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