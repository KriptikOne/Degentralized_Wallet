import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMetaMaskSnap } from "@/hooks/use-metamask-snap";
import { AlertTriangle, Loader2, Wallet } from "lucide-react";

export default function ConnectWallet() {
  const { isConnected, isInstalled, error, connectSnap, disconnectSnap } = useMetaMaskSnap();

  return (
    <div className="max-w-md mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-6 w-6" />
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
            disabled={!isInstalled}
          >
            {isConnected ? (
              "Disconnect MetaMask"
            ) : isInstalled ? (
              "Connect MetaMask"
            ) : (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking MetaMask...
              </>
            )}
          </Button>

          {!isInstalled && (
            <p className="text-sm text-muted-foreground text-center">
              Please install MetaMask and the Dogecoin Snap to continue
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}