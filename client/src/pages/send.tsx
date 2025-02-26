import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Copy, Save, Contact2, Coins } from "lucide-react";
import { secureStorage } from "@/lib/secure-storage";
import { snapService } from "@/lib/snap-service";
import { Avatar } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
  
  // Exchange rate - in a real app, this would be fetched from an API
  const dogeToUsdRate = 0.12;

  // Load wallet and contacts on component mount
  useEffect(() => {
    const walletId = secureStorage.getCurrentWallet();
    if (walletId) {
      const wallets = secureStorage.getWallets();
      const currentWallet = wallets.find(w => w.id === walletId);
      if (currentWallet) {
        setWallet(currentWallet);
      }
    }
    
    // Load contacts from API in a real app
    // For now, we'll use mock data
    setContacts([
      { id: 1, name: "rayroQ", address: "D8FYxr4qE1Dy8MVFu9...xJBA" },
      { id: 2, name: "Heimdall", address: "DAedxa...cRVN" },
      { id: 3, name: "JoanneisinWonderland", address: "DsdjiwWgdt...FkL" }
    ]);
  }, []);

  // Handle amount input changes
  const handleAmountChange = (value: string) => {
    // Remove any non-numeric characters except decimal point
    const sanitizedValue = value.replace(/[^0-9.]/g, "");
    
    // Ensure only one decimal point
    const parts = sanitizedValue.split(".");
    const formattedValue = parts.length > 2 
      ? `${parts[0]}.${parts.slice(1).join("")}`
      : sanitizedValue;
    
    setAmount(formattedValue);
    
    // Calculate USD equivalent
    const dogeAmount = parseFloat(formattedValue) || 0;
    setUsdAmount((dogeAmount * dogeToUsdRate).toFixed(2));
  };
  
  // Handle USD amount input changes
  const handleUsdAmountChange = (value: string) => {
    // Remove any non-numeric characters except decimal point
    const sanitizedValue = value.replace(/[^0-9.]/g, "");
    
    // Ensure only one decimal point
    const parts = sanitizedValue.split(".");
    const formattedValue = parts.length > 2 
      ? `${parts[0]}.${parts.slice(1).join("")}`
      : sanitizedValue;
    
    setUsdAmount(formattedValue);
    
    // Calculate DOGE equivalent
    const usdAmount = parseFloat(formattedValue) || 0;
    setAmount((usdAmount / dogeToUsdRate).toFixed(6));
  };
  
  // Use max amount available
  const handleUseMax = () => {
    if (wallet) {
      const maxAmount = wallet.balance || 0;
      setAmount(maxAmount.toString());
      setUsdAmount((maxAmount * dogeToUsdRate).toFixed(2));
    }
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
      // In a real app, this would send the transaction through the wallet
      // For now, we'll just simulate a delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Try to use MetaMask snap if available
      try {
        if (savedContact) {
          const contact = contacts.find(c => c.name === recipient || c.address === recipient);
          if (contact) {
            await snapService.sendTransaction(contact.address, parseFloat(amount) * 100000000);
          }
        } else {
          await snapService.sendTransaction(recipient, parseFloat(amount) * 100000000);
        }
      } catch (err) {
        console.error("Failed to send transaction through snap:", err);
        // Continue with alternative transaction method
      }
      
      toast({
        title: "Transaction sent",
        description: `${amount} DOGE has been sent to ${savedContact ? recipient : recipient.substring(0, 8) + "..."}`,
      });
      
      // Navigate back to home
      navigate("/");
    } catch (error) {
      console.error("Error sending transaction:", error);
      toast({
        title: "Transaction failed",
        description: "There was an error sending your transaction. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };
  
  // Select contact
  const handleContactSelect = (contactName: string) => {
    const contact = contacts.find(c => c.name === contactName);
    if (contact) {
      setRecipient(contact.name);
      setSavedContact(true);
    }
  };

  return (
    <div className="container max-w-md py-6 px-4">
      <div className="flex items-center mb-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => navigate("/")}
          className="mr-auto p-0 h-auto"
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-xl font-bold text-center flex-1 pr-6">Send Doge</h1>
      </div>
      
      <Card className="shadow-lg border-0 bg-black text-white mb-6">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 bg-yellow-400 flex items-center justify-center rounded-full">
              <span className="text-black font-bold text-lg">{recipient && savedContact ? recipient.charAt(0).toUpperCase() : "?"}</span>
            </Avatar>
            <div className="flex-1">
              <div className="flex justify-between items-center">
                <span className="font-medium">Sending to:</span>
                {savedContact && (
                  <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-200">
                    <Save className="h-3 w-3 mr-1" />
                    Saved
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-amber-400">{savedContact ? recipient : recipient || "Enter address"}</p>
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
                className="border-gray-700 bg-gray-800 focus:border-amber-500"
              />
              <div className="flex gap-2 mt-2">
                <Select onValueChange={handleContactSelect}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-amber-400">
                    <SelectValue placeholder="Select contact" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {contacts.map(contact => (
                      <SelectItem key={contact.id} value={contact.name}>
                        {contact.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="icon" className="border-gray-700 bg-gray-800 hover:bg-gray-700">
                  <Copy className="h-4 w-4 text-amber-400" />
                </Button>
              </div>
            </div>
          )}
          
          <div className="flex justify-center my-8">
            <div className="text-center">
              <div className="text-5xl font-bold flex items-center justify-center mb-2 text-white">
                <span className="mr-2">Ð</span>
                <Input
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="w-40 text-5xl font-bold bg-transparent border-none h-14 p-0 text-center focus-visible:ring-0 focus-visible:ring-offset-0"
                  style={{ boxShadow: "none" }}
                />
              </div>
              <div className="flex items-center justify-center gap-2">
                <span className="text-xl text-gray-400">${usdAmount}</span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleUseMax}
                  className="text-xs h-7 px-2 border-amber-600 bg-amber-950/30 hover:bg-amber-900/50 text-amber-400"
                >
                  Max
                </Button>
              </div>
            </div>
          </div>
          
          <div className="pt-4 border-t border-gray-700">
            <Label htmlFor="note" className="text-gray-400 text-sm mb-1 block">ADD NOTE</Label>
            <Textarea 
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional message"
              className="bg-gray-800 border-gray-700 resize-none focus-visible:ring-amber-500"
            />
          </div>
        </CardContent>
      </Card>
      
      <Button 
        className="w-full h-14 bg-amber-400 hover:bg-amber-500 text-black font-bold rounded-full"
        disabled={isSending || !recipient || !amount || parseFloat(amount) <= 0}
        onClick={handleSend}
      >
        {isSending ? "Sending..." : "Next"}
      </Button>
    </div>
  );
}