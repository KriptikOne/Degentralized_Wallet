import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function ConnectNodePage() {
  const [nodeUrl, setNodeUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const handleConnect = async () => {
    if (!nodeUrl.trim()) {
      toast({
        title: "Error",
        description: "Please enter a node URL",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);

    try {
      // Simulate connection process
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Store connection info in localStorage
      localStorage.setItem("doge_node_connected", "true");
      localStorage.setItem("doge_node_url", nodeUrl);
      if (apiKey) {
        localStorage.setItem("doge_node_api_key", apiKey);
      }
      
      // Update UI
      toast({
        title: "Success",
        description: "Connected to Dogecoin node successfully",
      });
      
      // Trigger storage event to notify other components
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "doge_node_connected",
          newValue: "true",
        })
      );
      
      // Navigate to wallet page
      navigate("/home");
    } catch (error) {
      console.error("Error connecting to node:", error);
      toast({
        title: "Connection Failed",
        description: "Could not connect to the Dogecoin node. Please check the URL and try again.",
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="container max-w-md mx-auto py-8">
      <Card className="border-doge">
        <CardHeader>
          <CardTitle className="text-center">Connect to Dogecoin Node</CardTitle>
          <CardDescription className="text-center">
            Enter your Dogecoin node details to connect
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nodeUrl">Node URL</Label>
            <Input
              id="nodeUrl"
              placeholder="http://localhost:22555 or https://node.example.com"
              value={nodeUrl}
              onChange={(e) => setNodeUrl(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Enter the full URL including protocol (http:// or https://)
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key (Optional)</Label>
            <Input
              id="apiKey"
              type="password"
              placeholder="Your node API key if required"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Some node providers require an API key for access
            </p>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            onClick={handleConnect} 
            disabled={isConnecting} 
            className="w-full"
          >
            {isConnecting ? "Connecting..." : "Connect to Node"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}