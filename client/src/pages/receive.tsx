import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  ArrowLeft, 
  Copy, 
  QrCode, 
  Download, 
  Send, 
  CreditCard,
  ClipboardCopy,
  Check,
  Share2,
  RefreshCw
} from "lucide-react";
import { secureStorage } from "@/lib/secure-storage";
import { SiDogecoin } from "react-icons/si";

interface PaymentRequest {
  id: string;
  amount: number;
  description: string;
  sender: string;
  date: string;
  status: "pending" | "completed" | "expired";
}

// Function to fetch current DOGE to USD exchange rate from our backend
async function fetchCurrentExchangeRate(): Promise<number> {
  try {
    // Use our backend proxy endpoint to avoid CORS issues
    const response = await fetch("/api/exchange-rate/doge");
    const data = await response.json();
    
    if (data && data.rate) {
      console.log(`Exchange rate fetched (source: ${data.source}): $${data.rate}`);
      return data.rate;
    }
    
    throw new Error("Invalid response from exchange rate API");
  } catch (error) {
    console.error("Error fetching exchange rate:", error);
    return 0.12; // Fallback default rate
  }
}

export default function Receive() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("qr");
  const [walletAddress, setWalletAddress] = useState("");
  const [wallet, setWallet] = useState<any>(null);
  const [showAmountDialog, setShowAmountDialog] = useState(false);
  const [requestAmount, setRequestAmount] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  const [qrWithAmount, setQrWithAmount] = useState(false);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [dogeToUsdRate, setDogeToUsdRate] = useState(0.12);
  const [isRateLoading, setIsRateLoading] = useState(false);
  
  // Load wallet on component mount
  useEffect(() => {
    const walletId = secureStorage.getCurrentWallet();
    if (walletId) {
      const wallets = secureStorage.getWallets();
      const currentWallet = wallets.find(w => w.id === walletId);
      if (currentWallet) {
        setWallet(currentWallet);
        setWalletAddress(currentWallet.address || "DC8iWy...GoHH");
      }
    } else {
      // Mock address if no wallet found
      setWalletAddress("DC8iWy...GoHH");
    }
    
    // Load saved payment requests (in a real app from API or localStorage)
    const savedRequests = localStorage.getItem("payment_requests");
    if (savedRequests) {
      try {
        setPaymentRequests(JSON.parse(savedRequests));
      } catch (e) {
        console.error("Error parsing payment requests:", e);
      }
    }
  }, []);
  
  // Fetch and update exchange rate
  useEffect(() => {
    async function updateExchangeRate() {
      setIsRateLoading(true);
      try {
        const rate = await fetchCurrentExchangeRate();
        if (rate > 0) {
          setDogeToUsdRate(rate);
          console.log(`Exchange rate updated: ${rate}`);
        }
      } catch (error) {
        console.error("Failed to update exchange rate:", error);
      } finally {
        setIsRateLoading(false);
      }
    }
    
    updateExchangeRate();
    
    // Update rate every 3 minutes
    const interval = setInterval(() => {
      updateExchangeRate();
    }, 3 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Copy wallet address to clipboard
  const handleCopyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    toast({
      title: "Address copied",
      description: "Wallet address copied to clipboard",
    });
  };
  
  // Create payment request
  const handleCreateRequest = () => {
    if (!requestAmount || parseFloat(requestAmount) <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }
    
    const newRequest: PaymentRequest = {
      id: crypto.randomUUID(),
      amount: parseFloat(requestAmount),
      description: requestDescription || "Payment request",
      sender: "You",
      date: new Date().toISOString(),
      status: "pending",
    };
    
    const updatedRequests = [...paymentRequests, newRequest];
    setPaymentRequests(updatedRequests);
    localStorage.setItem("payment_requests", JSON.stringify(updatedRequests));
    
    // Set amount in QR code tab
    setQrWithAmount(true);
    setShowAmountDialog(false);
    // Switch to the QR tab to show the generated QR with amount
    setActiveTab("qr");
    
    toast({
      title: "Request created",
      description: "Payment request created successfully. You can now share it with others.",
    });
  };
  
  // Save QR code (in a real app, this would save the image)
  const handleSaveQR = () => {
    toast({
      title: "QR code saved",
      description: "QR code has been saved to your device",
    });
  };
  
  // Format date string
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="container max-w-md py-4 px-0">
      <div className="flex items-center mb-6">
        <div className="flex-1 flex items-center pl-4">
          <QrCode className="h-10 w-10 text-primary stable-gold-glow" />
          <h1 className="text-3xl font-bold ml-4 stable-gold-glow">Receive DOGE</h1>
        </div>
        <Button 
          variant="outline" 
          size="sm"
          className="rounded-full px-4 py-6 mr-4 border-[#E6C388] dark:border-primary doge-button-glow"
          onClick={() => navigate("/")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>
      
      <Tabs 
        value={activeTab} 
        onValueChange={setActiveTab} 
        className="w-full"
      >
        <TabsList className="mb-6 w-full">
          <TabsTrigger value="qr" className="flex-1">
            <QrCode className="h-4 w-4 mr-2 doge-glow" />
            QR Code
          </TabsTrigger>
          <TabsTrigger value="requests" className="flex-1">
            <CreditCard className="h-4 w-4 mr-2 doge-glow" />
            Payment Requests
          </TabsTrigger>
        </TabsList>
        
        {/* QR Code Tab */}
        <TabsContent value="qr" className="mt-0 px-2">
          <Card className="overflow-hidden rounded-xl">
            <CardContent className="p-6 flex flex-col items-center">
              {/* QR Code Display */}
              <div className="bg-white rounded-xl p-2 mb-4 w-64 h-64">
                <div className="relative w-full h-full flex items-center justify-center">
                  {/* This would be a real QR code in a production app */}
                  <div className="absolute inset-0 rounded-lg">
                    {/* Simulated QR code for display */}
                    <svg width="100%" height="100%" viewBox="0 0 100 100">
                      <rect x="10" y="10" width="20" height="20" fill="black" />
                      <rect x="70" y="10" width="20" height="20" fill="black" />
                      <rect x="10" y="70" width="20" height="20" fill="black" />
                      
                      {/* Simulated QR dots */}
                      {Array.from({ length: 15 }).map((_, i) => (
                        Array.from({ length: 15 }).map((_, j) => (
                          <circle 
                            key={`${i}-${j}`} 
                            cx={20 + i * 4} 
                            cy={20 + j * 4} 
                            r="1" 
                            fill="black" 
                            style={{ opacity: Math.random() > 0.5 ? 1 : 0 }}
                          />
                        ))
                      ))}
                      
                      {/* Doge logo in center */}
                      <circle cx="50" cy="50" r="10" fill="#f3f4f6" stroke="#1f2937" strokeWidth="0.5" />
                      <image 
                        href="https://cryptologos.cc/logos/dogecoin-doge-logo.png" 
                        x="40" 
                        y="40" 
                        height="20" 
                        width="20" 
                      />
                    </svg>
                  </div>
                  
                  {qrWithAmount && (
                    <div className="absolute bottom-1 right-1 bg-primary text-black text-xs rounded-md px-2 py-1 font-bold flex flex-col items-end">
                      <div>Ð{requestAmount}</div>
                      <div className="text-[10px] opacity-80">${(parseFloat(requestAmount) * dogeToUsdRate).toFixed(2)}</div>
                    </div>
                  )}
                </div>
                
                {/* Logo Overlay */}
                <div className="flex justify-center items-center">
                  <div className="flex items-center rounded-md bg-white text-black px-2 py-1 text-xs">
                    <SiDogecoin className="h-4 w-4 mr-1 text-primary stable-gold-glow" />
                    <span className="font-bold">MyDoge</span>
                  </div>
                </div>
              </div>
              
              {/* Actions under QR */}
              <div className="flex w-full justify-between mt-4 mb-6">
                <Button 
                  variant="outline"
                  onClick={() => setShowAmountDialog(true)}
                  className="border-[#E6C388] dark:border-primary doge-button-glow"
                >
                  Set Amount
                </Button>
                <Button 
                  variant="outline"
                  onClick={handleSaveQR}
                  className="border-[#E6C388] dark:border-primary doge-button-glow"
                >
                  Save QR
                </Button>
              </div>
              
              {/* Wallet Address Section */}
              <div className="w-full border rounded-lg p-3 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">WALLET ADDRESS</div>
                  <div className="font-mono text-primary">{walletAddress}</div>
                </div>
                <Button 
                  size="sm"
                  onClick={handleCopyAddress}
                  className="doge-button-glow"
                >
                  <Copy className="h-4 w-4 mr-1 doge-glow" />
                  Copy
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <div className="mt-4 flex flex-col gap-2">
            <Button 
              variant="outline" 
              className="w-full flex items-center justify-center gap-2 border-[#E6C388] dark:border-primary doge-button-glow"
              onClick={() => {
                navigator.share({
                  title: 'My Dogecoin Address',
                  text: `My Dogecoin address: ${walletAddress}`,
                  url: `dogecoin:${walletAddress}${qrWithAmount ? `?amount=${requestAmount}` : ''}`
                }).catch(err => {
                  toast({
                    title: "Sharing not supported",
                    description: "Please copy the address manually.",
                  });
                });
              }}
            >
              <Share2 className="h-4 w-4 doge-glow" />
              Share Address
            </Button>
          </div>
        </TabsContent>
        
        {/* Payment Requests Tab */}
        <TabsContent value="requests" className="space-y-4 mt-0 px-2">
          <Card className="rounded-xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl">Payment Requests</CardTitle>
              <CardDescription>
                View and manage payment requests
              </CardDescription>
            </CardHeader>
            <CardContent className="py-6">
              {paymentRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CreditCard className="h-16 w-16 text-muted-foreground/40 mb-4" />
                  <h3 className="text-xl font-medium mb-2">No payment requests</h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    Create payment requests to receive Dogecoin from others
                  </p>
                  <Button 
                    onClick={() => setShowAmountDialog(true)}
                    className="mt-4 doge-button-glow"
                  >
                    <CreditCard className="h-5 w-5 mr-2" />
                    Create Payment Request
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {paymentRequests.map(request => (
                    <Card key={request.id}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-medium">{request.description}</h3>
                            <p className="text-sm text-muted-foreground">{formatDate(request.date)}</p>
                          </div>
                          <div className={`px-2 py-1 rounded text-xs ${
                            request.status === 'completed' 
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                              : request.status === 'expired'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                          }`}>
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </div>
                        </div>
                        <div className="flex justify-between items-center mt-3">
                          <div>
                            <div className="text-xl font-bold text-primary">Ð{request.amount.toFixed(2)}</div>
                            <div className="text-xs text-muted-foreground">
                              ≈ ${(request.amount * dogeToUsdRate).toFixed(2)} USD
                            </div>
                          </div>
                          {request.status === 'pending' && (
                            <Button 
                              size="sm"
                              className="doge-button-glow"
                              onClick={() => {
                                // Set the current request amount in the QR code and switch to QR tab
                                setRequestAmount(request.amount.toString());
                                setRequestDescription(request.description);
                                setQrWithAmount(true);
                                setActiveTab("qr");
                                toast({
                                  title: "Ready to share",
                                  description: "QR code generated. You can now share it with the recipient."
                                });
                              }}
                            >
                              <QrCode className="h-4 w-4 mr-1" />
                              Show QR
                            </Button>
                          )}
                          {request.status === 'completed' && (
                            <div className="flex items-center text-green-600 dark:text-green-400 text-sm">
                              <Check className="h-4 w-4 mr-1" />
                              Paid
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Set Amount Dialog */}
      <Dialog open={showAmountDialog} onOpenChange={setShowAmountDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Payment Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (DOGE)</Label>
              <Input 
                id="amount" 
                type="number" 
                placeholder="Enter amount" 
                value={requestAmount}
                onChange={(e) => setRequestAmount(e.target.value)}
              />
              {requestAmount && parseFloat(requestAmount) > 0 && (
                <div className="text-xs text-muted-foreground mt-1 flex items-center">
                  <span>≈ ${(parseFloat(requestAmount) * dogeToUsdRate).toFixed(2)} USD</span>
                  <div 
                    className="ml-1 rounded-full bg-muted h-4 w-4 flex items-center justify-center cursor-pointer"
                    onClick={async () => {
                      if (isRateLoading) return; // Prevent multiple clicks
                      
                      setIsRateLoading(true);
                      try {
                        const rate = await fetchCurrentExchangeRate();
                        if (rate > 0) {
                          setDogeToUsdRate(rate);
                          toast({
                            title: "Rate updated",
                            description: `Current DOGE/USD rate: $${rate.toFixed(4)}`
                          });
                        }
                      } catch (error) {
                        console.error("Failed to update exchange rate:", error);
                        toast({
                          title: "Failed to update rate",
                          description: "Using previous rate",
                          variant: "destructive"
                        });
                      } finally {
                        setTimeout(() => {
                          setIsRateLoading(false);
                        }, 500); // Add a slight delay to give visual feedback
                      }
                    }}
                  >
                    <RefreshCw className={`h-3 w-3 ${isRateLoading ? 'animate-spin' : ''} doge-glow`} />
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input 
                id="description" 
                placeholder="What's this payment for?" 
                value={requestDescription}
                onChange={(e) => setRequestDescription(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end space-x-2">
            <Button 
              variant="outline" 
              onClick={() => setShowAmountDialog(false)}
              className="border-[#E6C388] dark:border-primary doge-button-glow"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateRequest}
              className="doge-button-glow"
            >
              Create Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}