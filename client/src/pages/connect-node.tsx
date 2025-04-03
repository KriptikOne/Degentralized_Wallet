import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Database, Loader2, Shield } from "lucide-react";
import { useLocation } from "wouter";

export default function ConnectNode() {
  const [nodeUrl, setNodeUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const handleConnect = async () => {
    if (!nodeUrl) {
      setError("Node URL is required");
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      // This is just a simulation since we don't have actual node connection logic yet
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Set connected flag in localStorage
      localStorage.setItem("doge_node_connected", "true");
      localStorage.setItem("doge_node_url", nodeUrl);
      
      // If auth provided, store it
      if (username && password) {
        localStorage.setItem("doge_node_auth", JSON.stringify({ username, password }));
      }
      
      toast({
        title: "Connected successfully",
        description: "Your wallet is now connected to the Dogecoin node.",
      });

      // Navigate back to the wallet view
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to node");
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-6 w-6 text-blue-500" />
            Connect to Dogecoin Node
          </CardTitle>
          <CardDescription>
            Connect your wallet directly to a Dogecoin node for improved security and sovereignty
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-md">
              <AlertTriangle className="h-4 w-4" />
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="nodeUrl">Node URL</Label>
            <Input
              id="nodeUrl"
              placeholder="http://localhost:22555"
              value={nodeUrl}
              onChange={(e) => setNodeUrl(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Enter the URL of your Dogecoin node, including port number
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-px bg-muted flex-1" />
            <span className="text-xs text-muted-foreground">Optional Authentication</span>
            <div className="h-px bg-muted flex-1" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="username">RPC Username</Label>
              <Input
                id="username"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">RPC Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <Separator className="my-4" />

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => navigate("/")}>
              Cancel
            </Button>
            <Button
              onClick={handleConnect}
              disabled={isConnecting || !nodeUrl}
            >
              {isConnecting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                "Connect to Node"
              )}
            </Button>
          </div>
          
          <div className="mt-6 p-3 border rounded-md bg-amber-50/50 dark:bg-amber-900/20">
            <div className="flex items-start gap-2">
              <Shield className="h-5 w-5 text-amber-500 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium mb-1">Security Note</h4>
                <p className="text-xs text-muted-foreground">
                  Connecting to your own node provides greater privacy and control over your wallet.
                  Make sure your node is properly secured with strong authentication.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}