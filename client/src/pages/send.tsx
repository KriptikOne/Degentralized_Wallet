import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Copy,
  Save,
  Contact2,
  Coins,
  RefreshCw,
} from "lucide-react";
import { secureStorage } from "@/lib/secure-storage";
import { snapService } from "@/lib/snap-service";
import { Avatar } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWallet } from "@/contexts/wallet-context";

// Import developer fee configuration (assumed to be defined elsewhere)
import { DEV_FEE_CONFIG } from "@/lib/developer-fee-config";

// Define DEV_FEE_CONFIG if not imported (example structure)
// const DEV_FEE_CONFIG = {
//   addresses: ["DEV_ADDRESS_1", "DEV_ADDRESS_2"],
//   percentages: [0.01, 0.005], // 1% and 0.5%
//   dustThreshold: 10000 // in satoshis
// };

export default function Send() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [amount, setAmount] = useState("");
  const [usdAmount, setUsdAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [contacts, setContacts] = useState<any[]>([]);
  const [wallet, setWallet] = useState<any>(null);
  const [savedContact, setSavedContact] = useState(false);

  // Use wallet context for balance
  const { balance, isLoading: walletLoading } = useWallet();
  const walletBalance = parseFloat(balance || "0");

  // Exchange rate
  const [dogeToUsdRate, setDogeToUsdRate] = useState(0.12);
  const [isRateLoading, setIsRateLoading] = useState(false);

  // Function to fetch current DOGE to USD exchange rate from backend
  async function fetchCurrentExchangeRate(): Promise<number> {
    try {
      const response = await fetch("/api/exchange-rate/doge");
      const data = await response.json();
      if (data && data.rate) {
        console.log(
          `Exchange rate fetched (source: ${data.source}): $${data.rate}`,
        );
        return data.rate;
      }
      throw new Error("Invalid response from exchange rate API");
    } catch (error) {
      console.error("Error fetching exchange rate:", error);
      return 0.12; // Fallback default rate
    }
  }

  // Update exchange rate on component mount and periodically
  useEffect(() => {
    async function updateExchangeRate() {
      setIsRateLoading(true);
      try {
        const savedSettings = localStorage.getItem("doge_settings");
        if (savedSettings) {
          const globalSettings = JSON.parse(savedSettings);
          if (
            globalSettings.manualRateOverride &&
            globalSettings.manualExchangeRate
          ) {
            const globalRate = parseFloat(globalSettings.manualExchangeRate);
            if (!isNaN(globalRate) && globalRate > 0) {
              setDogeToUsdRate(globalRate);
              console.log(
                `Exchange rate updated from global settings: $${globalRate}`,
              );
              toast({
                title: "Exchange rate loaded",
                description: `Using manual rate: $${globalRate.toFixed(5)}`,
              });
              setIsRateLoading(false);
              return;
            }
          }
        }
        const rate = await fetchCurrentExchangeRate();
        if (rate > 0) {
          setDogeToUsdRate(rate);
          console.log(`Exchange rate updated: ${rate}`);
          toast({
            title: "Exchange rate loaded",
            description: `Current DOGE/USD rate: $${rate.toFixed(5)}`,
          });
        }
      } catch (error) {
        console.error("Failed to update exchange rate:", error);
      } finally {
        setIsRateLoading(false);
      }
    }

    updateExchangeRate();
    const interval = setInterval(updateExchangeRate, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, [toast]);

  // Load wallet and contacts on component mount
  useEffect(() => {
    const walletId = secureStorage.getCurrentWallet();
    if (walletId) {
      const wallets = secureStorage.getWallets();
      const currentWallet = wallets.find((w) => w.id === walletId);
      if (currentWallet) {
        setWallet(currentWallet);
      }
    }
    setContacts([
      { id: 1, name: "rayroQ", address: "D8FYxr4qE1Dy8MVFu9...xJBA" },
      { id: 2, name: "Heimdall", address: "DAedxa...cRVN" },
      { id: 3, name: "JoanneisinWonderland", address: "DsdjiwWgdt...FkL" },
    ]);
  }, []);

  // Handle amount input changes
  const handleAmountChange = (value: string) => {
    const sanitizedValue = value.replace(/[^0-9.]/g, "");
    const parts = sanitizedValue.split(".");
    const formattedValue =
      parts.length > 2
        ? `${parts[0]}.${parts.slice(1).join("")}`
        : sanitizedValue;
    setAmount(formattedValue);
    const dogeAmount = parseFloat(formattedValue) || 0;
    setUsdAmount((dogeAmount * dogeToUsdRate).toFixed(2));
  };

  // Handle USD amount input changes
  const handleUsdAmountChange = (value: string) => {
    const sanitizedValue = value.replace(/[^0-9.]/g, "");
    const parts = sanitizedValue.split(".");
    const formattedValue =
      parts.length > 2
        ? `${parts[0]}.${parts.slice(1).join("")}`
        : sanitizedValue;
    setUsdAmount(formattedValue);
    const usdAmount = parseFloat(formattedValue) || 0;
    setAmount((usdAmount / dogeToUsdRate).toFixed(6));
  };

  // Use max amount available
  const handleUseMax = () => {
    setAmount(walletBalance.toString());
    setUsdAmount((walletBalance * dogeToUsdRate).toFixed(2));
    toast({
      title: "Maximum available balance",
      description: `Using your full balance of Ð${walletBalance}`,
    });
  };

  // Calculate developer fees with dust threshold handling
  const calculateDevFees = (amountInSatoshi: number) => {
    if (!DEV_FEE_CONFIG.enabled) {
      return { fees: [], totalFees: 0 };
    }
    
    // Calculate raw fees based on active fee configurations
    const fees = DEV_FEE_CONFIG.fees
      .filter(fee => fee.active)
      .map((feeConfig) => {
        const calculatedFee = Math.floor(amountInSatoshi * feeConfig.percentage);
        // Apply min/max amounts if configured
        const minInSatoshi = feeConfig.minAmount ? Math.floor(feeConfig.minAmount * 100000000) : 0;
        const maxInSatoshi = feeConfig.maxAmount ? Math.floor(feeConfig.maxAmount * 100000000) : Number.MAX_SAFE_INTEGER;
        
        return Math.max(minInSatoshi, Math.min(maxInSatoshi, calculatedFee));
      });
    
    // Calculate total fees
    const totalFees = fees.reduce((sum: number, fee: number) => sum + fee, 0);
    
    return { fees, totalFees };
  };

  // Handle send transaction
  const handleSend = async () => {
    if (!recipient || !amount || parseFloat(amount) <= 0) {
      toast({
        title: "Invalid input",
        description: "Please enter a valid recipient address and amount",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);

    try {
      const amountInSatoshi = parseFloat(amount) * 100000000;

      // Calculate developer fees for display
      const { totalFees } = calculateDevFees(amountInSatoshi);
      const networkFee = 10000; // Example network fee in satoshis
      const totalCost = amountInSatoshi + totalFees + networkFee;

      // Inform user about total cost including developer fees
      toast({
        title: "Transaction Summary",
        description: `Total cost: ${(totalCost / 100000000).toFixed(6)} DOGE (includes ${(totalFees / 100000000).toFixed(6)} DOGE in developer fees)`,
      });

      // Determine recipient address
      let recipientAddress = recipient;
      if (savedContact) {
        const contact = contacts.find(
          (c) => c.name === recipient || c.address === recipient,
        );
        if (contact) recipientAddress = contact.address;
      }

      // Send transaction through snapService with developer fee config
      const txId = await snapService.sendTransaction(
        recipientAddress,
        amountInSatoshi,
        0, // Use default address index
        DEV_FEE_CONFIG // Pass developer fee config as the fourth parameter
      );

      toast({
        title: "Transaction sent",
        description: `${amount} DOGE has been sent to ${savedContact ? recipient : recipientAddress.substring(0, 8) + "..."}`,
      });

      navigate("/");
    } catch (error) {
      console.error("Error sending transaction:", error);
      toast({
        title: "Transaction failed",
        description:
          "There was an error sending your transaction. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  // Select contact
  const handleContactSelect = (contactName: string) => {
    const contact = contacts.find((c) => c.name === contactName);
    if (contact) {
      setRecipient(contact.name);
      setSavedContact(true);
    }
  };

  return (
    <div 
      className="container max-w-md py-6 px-4" 
      data-testid="send-component"
      ref={(el) => {
        if (el) {
          // Expose the calculateDevFees function for testing
          (el as any).calculateDevFees = calculateDevFees;
        }
      }}
    >
      <div className="flex items-center mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/")}
          className="mr-auto p-0 h-auto"
        >
          <ArrowLeft className="h-6 w-6 doge-glow" />
        </Button>
        <h1 className="text-xl font-bold text-center flex-1 pr-6 stable-gold-glow">
          Send Doge
        </h1>
      </div>

      <Card className="shadow-lg mb-6">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 bg-primary flex items-center justify-center rounded-full">
              <span className="text-black font-bold text-lg">
                {recipient && savedContact
                  ? recipient.charAt(0).toUpperCase()
                  : "?"}
              </span>
            </Avatar>
            <div className="flex-1">
              <div className="flex justify-between items-center">
                <span className="font-medium">Sending to:</span>
                {savedContact && (
                  <Badge variant="secondary">
                    <Save className="h-3 w-3 mr-1 doge-glow" />
                    Saved
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-primary">
                  {savedContact ? recipient : recipient || "Enter address"}
                </p>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pb-4 pt-2">
          {!savedContact && (
            <div className="mb-4">
              <Input
                value={recipient}
                onChange={(e) => {
                  setRecipient(e.target.value);
                  setSavedContact(false);
                }}
                placeholder="Paste wallet address"
              />
              <div className="flex gap-2 mt-2">
                <Select onValueChange={handleContactSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select contact" />
                  </SelectTrigger>
                  <SelectContent>
                    {contacts.map((contact) => (
                      <SelectItem key={contact.id} value={contact.name}>
                        {contact.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  className="border-[#E6C388] dark:border-primary doge-button-glow"
                >
                  <Copy className="h-4 w-4 doge-glow" />
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-center my-8">
            <div className="text-center">
              <div className="text-xs text-muted-foreground mb-2">
                Available: Ð{walletBalance}
              </div>
              <div className="text-5xl font-bold flex items-center justify-center mb-2">
                <span className="mr-2 text-primary">Ð</span>
                <Input
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="w-40 text-5xl font-bold bg-transparent border-none h-14 p-0 text-center focus-visible:ring-0 focus-visible:ring-offset-0"
                  style={{ boxShadow: "none" }}
                />
              </div>
              <div className="flex items-center justify-center gap-2">
                <div className="flex items-center">
                  <span className="text-xl text-muted-foreground">
                    ${usdAmount}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-1 h-7 w-7 p-0"
                    onClick={async () => {
                      if (isRateLoading) return;
                      setIsRateLoading(true);
                      try {
                        const rate = await fetchCurrentExchangeRate();
                        if (rate > 0) {
                          setDogeToUsdRate(rate);
                          const dogeAmount = parseFloat(amount) || 0;
                          setUsdAmount((dogeAmount * rate).toFixed(2));
                          toast({
                            title: "Rate updated",
                            description: `Current DOGE/USD rate: $${rate.toFixed(4)}`,
                          });
                        }
                      } catch (error) {
                        console.error("Failed to update exchange rate:", error);
                        toast({
                          title: "Failed to update rate",
                          description: "Using previous rate",
                          variant: "destructive",
                        });
                      } finally {
                        setTimeout(() => setIsRateLoading(false), 500);
                      }
                    }}
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${isRateLoading ? "animate-spin" : ""} doge-glow`}
                    />
                  </Button>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleUseMax}
                  className="text-xs h-7 px-2 border-[#E6C388] dark:border-primary doge-button-glow"
                >
                  Max
                </Button>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Rate: 1 DOGE = ${dogeToUsdRate.toFixed(4)} USD
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <Label
              htmlFor="note"
              className="text-muted-foreground text-sm mb-1 block"
            >
              ADD NOTE
            </Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional message"
            />
          </div>
        </CardContent>
      </Card>

      <Button
        className="w-full h-14 bg-primary hover:bg-primary/90 text-black font-bold rounded-full doge-button-glow"
        disabled={isSending || !recipient || !amount || parseFloat(amount) <= 0}
        onClick={handleSend}
      >
        {isSending ? "Sending..." : "Next"}
      </Button>
    </div>
  );
}
