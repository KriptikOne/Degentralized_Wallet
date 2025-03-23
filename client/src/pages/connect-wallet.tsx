import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMetaMaskSnap } from "@/hooks/use-metamask-snap";
import { AlertTriangle, Download, Loader2, Wallet } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";

export default function ConnectWallet() {
  const { isConnected, isInstalled, error, isInitializing, connectSnap, disconnectSnap } = useMetaMaskSnap();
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
            <div className="relative">
              <Wallet className="h-6 w-6" />
              {isConnected && (
                <div className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-green-500 border border-white" />
              )}
            </div>
            Connect with MetaMask
          </CardTitle>
          <CardDescription>
            Connect your wallet using the Dogecoin MetaMask Snap
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4" />
              {error}
            </div>
          )}

          <Button
            className="w-full"
            onClick={isConnected ? disconnectSnap : connectSnap}
            disabled={isInitializing}
          >
            {isInitializing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Initializing MetaMask...
              </>
            ) : isConnected ? (
              "Disconnect MetaMask"
            ) : !isInstalled && !error ? (
              "Connect MetaMask"
            ) : (
              <>
                {error ? "Retry Connection" : "Connect MetaMask"}
              </>
            )}
          </Button>

          {!isInstalled && !isInitializing && !error && (
            <p className="text-sm text-muted-foreground text-center">
              Please install MetaMask and the Dogecoin Snap to continue
            </p>
          )}
        </CardContent>
      </Card>

      {isConnected && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-6 w-6" />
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