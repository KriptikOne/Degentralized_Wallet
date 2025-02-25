import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { snapService } from "@/lib/snap-service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Send, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";

interface Transaction {
  txid: string;
  amount: number;
  confirmations: number;
  time: number;
  type: "received" | "sent";
}

export function WalletInfo() {
  const [, navigate] = useLocation();
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sendAmount, setSendAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();

  const fetchWalletInfo = async () => {
    try {
      setLoading(true);
      const fetchedAddress = await snapService.getAddress();
      setAddress(fetchedAddress);

      const fetchedBalance = await snapService.getBalance();
      setBalance(fetchedBalance);

      const fetchedTransactions = await snapService.getTransactions();
      setTransactions(fetchedTransactions);

      toast({
        title: "Updated",
        description: "Wallet information has been refreshed",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch wallet information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchWalletInfo();
  };

  const handleSend = async () => {
    if (!sendAmount || !recipientAddress) {
      toast({
        title: "Error",
        description: "Please enter both amount and recipient address",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSending(true);
      const amountInSatoshi = Math.floor(parseFloat(sendAmount) * 100000000);
      const txId = await snapService.sendTransaction(recipientAddress, amountInSatoshi);
      toast({
        title: "Success",
        description: `Transaction sent successfully! TxID: ${txId}`,
      });
      setSendAmount("");
      setRecipientAddress("");
      fetchWalletInfo();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send transaction",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    fetchWalletInfo();
  }, []);

  return (
    <div className="space-y-4">
      {/* Back Button */}
      <div className="flex items-center mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="text-primary">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>

      <Card>
        <CardHeader className="relative">
          <CardTitle>Wallet Information</CardTitle>
          <CardDescription>Your Dogecoin wallet details and balance</CardDescription>
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute top-2 right-2" 
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label>Address</Label>
                <div className="font-mono text-sm break-all p-2 rounded bg-muted/50">{address}</div>
              </div>
              <div className="space-y-2">
                <Label>Balance</Label>
                <div className="text-xl font-bold text-primary">{balance} DOGE</div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Send DOGE</CardTitle>
          <CardDescription>Send Dogecoin to another address</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (DOGE)</Label>
            <Input
              id="amount"
              type="number"
              step="0.00000001"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
              placeholder="0.00"
              className="bg-background"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="recipient">Recipient Address</Label>
            <Input
              id="recipient"
              type="text"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="D..."
              className="bg-background"
            />
          </div>
          <Button 
            className="w-full"
            onClick={handleSend}
            disabled={isSending || !sendAmount || !recipientAddress}
          >
            {isSending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Send DOGE
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="relative">
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Your recent Dogecoin transactions</CardDescription>
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute top-2 right-2" 
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : transactions.length > 0 ? (
            <div className="space-y-4">
              {transactions.map((tx) => (
                <div
                  key={tx.txid}
                  className="p-4 rounded-lg border flex justify-between items-center"
                >
                  <div>
                    <div className="font-mono text-sm">{tx.txid.slice(0, 12)}...{tx.txid.slice(-8)}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(tx.time * 1000).toLocaleString()}
                    </div>
                  </div>
                  <div className={tx.type === "received" ? "text-green-600" : "text-red-600"}>
                    {tx.type === "received" ? "+" : "-"}{tx.amount} DOGE
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground">
              No transactions found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}