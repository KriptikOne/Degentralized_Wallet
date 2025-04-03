import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  QrCode,
  Camera,
  ClipboardCopy,
  Send,
  Check,
  CreditCard,
  Store,
  ArrowRight,
  ArrowLeft,
  X,
  Loader2,
  DollarSign,
  Coins
} from "lucide-react";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

// Mock function for QR code scanning
// In a real app, this would use the device camera and a QR code library
function useMockQRScanner() {
  const [scanning, setScanning] = useState(false);
  const [scannedText, setScannedText] = useState<string | null>(null);
  
  const startScanning = () => {
    setScanning(true);
    // Simulate scanning delay
    setTimeout(() => {
      // Generate random Dogecoin address for demo
      const mockAddress = "D" + Array(33).fill(0).map(() => 
        "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"[
          Math.floor(Math.random() * 58)
        ]
      ).join("");
      
      setScannedText(mockAddress);
      setScanning(false);
    }, 2000);
  };
  
  const stopScanning = () => {
    setScanning(false);
  };
  
  const resetScanner = () => {
    setScannedText(null);
  };
  
  return { scanning, scannedText, startScanning, stopScanning, resetScanner };
}

// Interface for payment details
interface PaymentDetails {
  receiverAddress: string;
  amount: number;
  description: string;
  currency: "USD" | "DOGE";
}

export default function Scan() {
  const [activeTab, setActiveTab] = useState("scan");
  const [scanMode, setScanMode] = useState<"payment" | "p2p">("payment");
  const [transactionType, setTransactionType] = useState<"send" | "receive">("receive");
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails>({
    receiverAddress: "",
    amount: 0,
    description: "",
    currency: "DOGE"
  });
  const [exchangeRate, setExchangeRate] = useState(0.12); // 1 DOGE = $0.12 USD
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const cameraRef = useRef<HTMLDivElement>(null);
  
  const { scanning, scannedText, startScanning, stopScanning, resetScanner } = useMockQRScanner();
  
  // Handle QR code scan completion
  useEffect(() => {
    if (scannedText) {
      // Different behavior based on mode
      if (scanMode === "payment") {
        if (transactionType === "receive") {
          // Store owner scanning customer's address
          setPaymentDetails(prev => ({
            ...prev,
            receiverAddress: scannedText
          }));
          setInvoiceDialogOpen(true);
        } else {
          // Customer scanning payment request
          toast({
            title: "Address Scanned",
            description: "Merchant payment address detected. Redirecting to payment screen.",
          });
          
          // In a real app, this would parse a payment URI for details
          // For now, just simulate redirecting to send page with the address
          setTimeout(() => {
            navigate(`/send?address=${scannedText}&amount=100`);
          }, 1500);
        }
      } else {
        // P2P transfer mode
        if (transactionType === "send") {
          // User wants to send to scanned address
          toast({
            title: "Address Scanned",
            description: "Dogecoin address detected. Redirecting to send screen.",
          });
          
          setTimeout(() => {
            navigate(`/send?address=${scannedText}`);
          }, 1500);
        } else {
          // User wants to receive - copy address to clipboard
          navigator.clipboard.writeText(scannedText).then(() => {
            toast({
              title: "Address Copied",
              description: "The scanned Dogecoin address has been copied to your clipboard.",
            });
          });
        }
      }
    }
  }, [scannedText, scanMode, transactionType, navigate, toast]);
  
  // Handle payment processing
  const handleSendPaymentRequest = () => {
    if (!paymentDetails.receiverAddress || paymentDetails.amount <= 0) {
      toast({
        title: "Invalid payment details",
        description: "Please enter a valid address and amount",
        variant: "destructive",
      });
      return;
    }
    
    setProcessing(true);
    
    // Simulate API call to send payment request
    setTimeout(() => {
      setProcessing(false);
      setSuccess(true);
      
      // Close dialog after showing success
      setTimeout(() => {
        setInvoiceDialogOpen(false);
        setSuccess(false);
        resetScanner();
        
        // If store owner, redirect to shop
        if (scanMode === "payment" && transactionType === "receive") {
          navigate("/shop");
        }
      }, 2000);
    }, 2000);
  };
  
  // Convert between USD and DOGE
  const convertCurrency = (amount: number, from: "USD" | "DOGE", to: "USD" | "DOGE"): number => {
    if (from === to) return amount;
    return from === "USD" ? amount / exchangeRate : amount * exchangeRate;
  };
  
  // Format currency with symbol
  const formatCurrency = (amount: number, currency: "USD" | "DOGE"): string => {
    return currency === "USD" 
      ? `$${amount.toFixed(2)}` 
      : `${amount.toFixed(2)} DOGE`;
  };
  
  return (
    <div className="container py-8 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <QrCode className="h-8 w-8 text-amber-500 doge-glow" />
          Scan & Pay
        </h1>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => navigate("/")}
          className="flex items-center doge-button-glow"
        >
          <ArrowRight className="h-4 w-4 mr-1 rotate-180 doge-glow" />
          <span className="stable-gold-glow">Back</span>
        </Button>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6 w-full">
          <TabsTrigger value="scan" className="flex-1">
            <Camera className="h-4 w-4 mr-2 doge-glow" />
            Scan
          </TabsTrigger>
          <TabsTrigger value="requests" className="flex-1">
            <CreditCard className="h-4 w-4 mr-2 doge-glow" />
            Payment Requests
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="scan" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="stable-gold-glow">Scan QR Code</CardTitle>
                  <CardDescription>
                    Scan a QR code to send or receive payments
                  </CardDescription>
                </div>
                
                <div className="bg-muted/50 p-1 rounded-lg flex">
                  <Button
                    variant={scanMode === "payment" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setScanMode("payment")}
                    className={scanMode === "payment" ? "bg-gradient-to-r from-amber-500 to-orange-500" : ""}
                  >
                    <Store className="h-4 w-4 mr-1 doge-glow" />
                    Store
                  </Button>
                  <Button
                    variant={scanMode === "p2p" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setScanMode("p2p")}
                    className={scanMode === "p2p" ? "bg-gradient-to-r from-amber-500 to-orange-500" : ""}
                  >
                    <Send className="h-4 w-4 mr-1 doge-glow" />
                    P2P
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Scan Type Selection */}
              <div className="bg-muted/30 p-4 rounded-lg">
                <RadioGroup 
                  value={transactionType}
                  onValueChange={(value) => setTransactionType(value as "send" | "receive")}
                  className="flex gap-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="receive" id="receive" />
                    <Label htmlFor="receive" className="cursor-pointer">
                      I'm {scanMode === "payment" ? "collecting payment" : "receiving Dogecoin"}
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="send" id="send" />
                    <Label htmlFor="send" className="cursor-pointer">
                      I'm {scanMode === "payment" ? "making payment" : "sending Dogecoin"}
                    </Label>
                  </div>
                </RadioGroup>
              </div>
              
              {/* Camera Scanner */}
              <div
                ref={cameraRef}
                className={`relative aspect-square border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/20 overflow-hidden ${
                  scanning ? "border-amber-500" : "border-muted-foreground"
                }`}
              >
                {scanning ? (
                  <>
                    <div className="absolute inset-0 bg-black/5"></div>
                    <div className="relative z-10 flex flex-col items-center gap-2">
                      <div className="animate-pulse bg-amber-500/20 w-40 h-40 flex items-center justify-center rounded-lg">
                        <QrCode className="h-20 w-20 text-amber-500 animate-pulse doge-glow" />
                      </div>
                      <p className="text-sm font-medium">Scanning QR Code...</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={stopScanning}
                        className="mt-2"
                      >
                        <X className="h-4 w-4 mr-1 doge-glow" />
                        Cancel
                      </Button>
                    </div>
                    
                    {/* Scan animation */}
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-amber-500 animate-scan"></div>
                  </>
                ) : scannedText ? (
                  <div className="flex flex-col items-center gap-4 p-6">
                    <div className="bg-green-50 dark:bg-green-900/20 w-16 h-16 rounded-full flex items-center justify-center">
                      <Check className="h-8 w-8 text-green-500 doge-glow" />
                    </div>
                    <div className="text-center">
                      <h3 className="font-medium stable-gold-glow">Address Scanned!</h3>
                      <p className="text-sm text-muted-foreground truncate max-w-[200px]">
                        {scannedText.slice(0, 12)}...{scannedText.slice(-8)}
                      </p>
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="doge-button-glow"
                        onClick={resetScanner}
                      >
                        Scan Again
                      </Button>
                      <Button
                        size="sm"
                        className="doge-button-glow"
                        onClick={() => {
                          navigator.clipboard.writeText(scannedText);
                          toast({
                            title: "Copied to clipboard",
                            description: "The address has been copied to your clipboard",
                          });
                        }}
                      >
                        <ClipboardCopy className="h-4 w-4 mr-1 doge-glow" />
                        Copy
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 px-4 text-center">
                    <QrCode className="h-16 w-16 text-muted-foreground mb-2 doge-glow" />
                    <h3 className="font-medium stable-gold-glow">No QR Code Detected</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      Position a QR code in front of your camera to scan it
                    </p>
                    <Button 
                      onClick={startScanning}
                      className="bg-gradient-to-r from-amber-500 to-orange-500 doge-button-glow"
                    >
                      <Camera className="h-4 w-4 mr-2 doge-glow" />
                      Start Scanning
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Mode explanation */}
              <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg text-sm">
                <h3 className="font-medium flex items-center text-amber-800 dark:text-amber-400 stable-gold-glow">
                  <QrCode className="h-4 w-4 mr-2 doge-glow" />
                  {scanMode === "payment" ? "Store Payment Mode" : "Peer-to-Peer Mode"}
                </h3>
                <p className="mt-1 text-amber-700 dark:text-amber-300">
                  {scanMode === "payment" 
                    ? transactionType === "receive" 
                      ? "Scan a customer's wallet QR code to send them a payment request."
                      : "Scan a store's payment QR code to make a payment."
                    : transactionType === "receive"
                      ? "Scan a sender's QR code to receive Dogecoin directly."
                      : "Scan a recipient's QR code to send Dogecoin directly."
                  }
                </p>
              </div>
              
              {scanMode === "payment" && transactionType === "receive" && (
                <div className="flex justify-center">
                  <Button
                    variant="outline"
                    className="doge-button-glow"
                    onClick={() => {
                      navigate("/shop");
                    }}
                  >
                    <Store className="h-4 w-4 mr-2 doge-glow" />
                    Go to Store Management
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Invoice Creation Dialog */}
          <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create Payment Request</DialogTitle>
              </DialogHeader>
              
              {success ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="bg-green-50 dark:bg-green-900/20 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                    <Check className="h-8 w-8 text-green-500 doge-glow" />
                  </div>
                  <h3 className="text-xl font-medium mb-2 stable-gold-glow">Payment Request Sent!</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    The invoice has been sent to the customer's wallet.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-2 doge-button-glow"
                    onClick={() => {
                      setInvoiceDialogOpen(false);
                      setSuccess(false);
                      resetScanner();
                    }}
                  >
                    Close
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-4 py-4">
                    <Alert className="bg-muted/30 border-muted">
                      <div className="flex items-center">
                        <QrCode className="h-4 w-4 mr-2 text-amber-500 doge-glow" />
                        <AlertDescription>
                          Creating invoice for <span className="font-medium">{paymentDetails.receiverAddress.slice(0, 8)}...{paymentDetails.receiverAddress.slice(-6)}</span>
                        </AlertDescription>
                      </div>
                    </Alert>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="amount" className="stable-gold-glow">Amount</Label>
                        <Input 
                          id="amount" 
                          type="number"
                          value={paymentDetails.amount.toString()}
                          onChange={(e) => {
                            const amount = parseFloat(e.target.value) || 0;
                            setPaymentDetails({...paymentDetails, amount});
                          }}
                          placeholder="0.00"
                          min="0"
                          step="0.01"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="currency" className="stable-gold-glow">Currency</Label>
                        <div className="flex rounded-md overflow-hidden h-10">
                          <Button
                            type="button"
                            variant={paymentDetails.currency === "USD" ? "default" : "outline"}
                            className={`w-full rounded-r-none doge-button-glow ${
                              paymentDetails.currency === "USD" ? "bg-gradient-to-r from-amber-500 to-orange-500" : ""
                            }`}
                            onClick={() => setPaymentDetails({...paymentDetails, currency: "USD"})}
                          >
                            <DollarSign className="h-4 w-4 mr-1 doge-glow" />
                            USD
                          </Button>
                          <Button
                            type="button"
                            variant={paymentDetails.currency === "DOGE" ? "default" : "outline"}
                            className={`w-full rounded-l-none doge-button-glow ${
                              paymentDetails.currency === "DOGE" ? "bg-gradient-to-r from-amber-500 to-orange-500" : ""
                            }`}
                            onClick={() => setPaymentDetails({...paymentDetails, currency: "DOGE"})}
                          >
                            <Coins className="h-4 w-4 mr-1 doge-glow" />
                            DOGE
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    {paymentDetails.amount > 0 && (
                      <div className="text-sm text-muted-foreground mt-1">
                        <span>Equivalent: </span>
                        {paymentDetails.currency === "USD" ? (
                          <span>{formatCurrency(convertCurrency(paymentDetails.amount, "USD", "DOGE"), "DOGE")}</span>
                        ) : (
                          <span>{formatCurrency(convertCurrency(paymentDetails.amount, "DOGE", "USD"), "USD")}</span>
                        )}
                      </div>
                    )}
                    
                    <div className="space-y-2">
                      <Label htmlFor="payment-desc" className="stable-gold-glow">Description (Optional)</Label>
                      <Textarea 
                        id="payment-desc" 
                        value={paymentDetails.description}
                        onChange={(e) => setPaymentDetails({...paymentDetails, description: e.target.value})}
                        placeholder="What is this payment for?"
                        rows={2}
                      />
                    </div>
                  </div>
                  
                  <DialogFooter>
                    <Button 
                      variant="outline"
                      className="doge-button-glow"
                      onClick={() => {
                        setInvoiceDialogOpen(false);
                        resetScanner();
                      }}
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleSendPaymentRequest}
                      disabled={processing || paymentDetails.amount <= 0}
                      className={processing ? "doge-button-glow" : "bg-gradient-to-r from-amber-500 to-orange-500 doge-button-glow"}
                    >
                      {processing ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2 doge-glow" />
                          Send Request
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>
        
        <TabsContent value="requests" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="stable-gold-glow">Payment Requests</CardTitle>
              <CardDescription>
                View and manage payment requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4 doge-glow" />
                <h3 className="text-lg font-medium mb-2 stable-gold-glow">No payment requests</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Payment requests received from stores will appear here
                </p>
                <Button 
                  variant="outline"
                  className="doge-button-glow"
                  onClick={() => setActiveTab("scan")}
                >
                  <QrCode className="h-4 w-4 mr-2 doge-glow" />
                  Scan a Payment QR Code
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}