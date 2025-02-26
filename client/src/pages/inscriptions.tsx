import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { type Inscription } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Home, Send, CircleHelp, Loader2, Upload, FileUp } from "lucide-react";
import { cn, isMagicNumber, formatPNL } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import confetti from 'canvas-confetti';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

// Define a specific type for metadata
interface InscriptionMetadata {
  title?: string;
  description?: string;
  [key: string]: any; // Allow for other properties
}

type View = "collectibles" | "listings" | "history";

export default function Inscriptions() {
  const [, navigate] = useLocation();
  const [activeView, setActiveView] = useState<View>("collectibles");
  const [isBlinking, setIsBlinking] = useState(false);
  const { toast } = useToast();
  
  // Dialog states
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [inscribeDialogOpen, setInscribeDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [sendData, setSendData] = useState({
    recipientAddress: "",
    inscription: "",
    feeRate: "0.042"
  });
  
  const [inscribeData, setInscribeData] = useState({
    recipientAddress: "DPhp7F8sxn6TH4f6EisX6iL8rn9ZVSVgAa",
    files: null as FileList | null,
    feeRate: "0.042",
    useCustomFee: false
  });
  
  const { data: inscriptions = [], isLoading } = useQuery<Inscription[]>({
    queryKey: ["/api/wallets/1/inscriptions"],
  });

  // Set to a magic number for testing celebration effect
  const price = 69.420;
  const pnl = 39.76;

  useEffect(() => {
    if (isMagicNumber(price)) {
      // Trigger confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });

      // Start blinking effect
      setIsBlinking(true);
      const blinkInterval = setInterval(() => {
        setIsBlinking(prev => !prev);
      }, 500);

      // Stop blinking after 6 seconds
      const blinkTimeout = setTimeout(() => {
        clearInterval(blinkInterval);
        setIsBlinking(false);
      }, 6000);

      return () => {
        clearInterval(blinkInterval);
        clearTimeout(blinkTimeout);
      };
    }
  }, [price]);

  if (isLoading) {
    return <div>Loading inscriptions...</div>;
  }

  const formattedPNL = formatPNL(pnl);

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 space-y-6 mb-16">
        {/* Balance Display */}
        <div className="text-center">
          <h1 
            className={cn(
              "text-4xl font-bold transition-colors",
              isMagicNumber(price) && isBlinking ? "text-primary" : "",
            )}
          >
            ${price.toFixed(3)}
          </h1>
          <p className={cn(
            "flex items-center justify-center gap-1",
            formattedPNL.className
          )}>
            {formattedPNL.text}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">
          <Button 
            variant="outline" 
            className="flex-1 max-w-[120px] flex items-center gap-1"
            onClick={() => setSendDialogOpen(true)}
          >
            <Send className="h-4 w-4" />
            Send
          </Button>
          <Button 
            variant="outline" 
            className="flex-1 max-w-[120px] flex items-center gap-1"
            onClick={() => setInscribeDialogOpen(true)}
          >
            <FileUp className="h-4 w-4" />
            Inscribe
          </Button>
        </div>

        {/* View Tabs */}
        <div className="flex border-b">
          {["Collectibles", "Listings", "History"].map((view) => (
            <button
              key={view}
              className={cn(
                "flex-1 pb-2 text-sm font-medium border-b-2 transition-colors",
                activeView.toLowerCase() === view.toLowerCase()
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setActiveView(view.toLowerCase() as View)}
            >
              {view}
            </button>
          ))}
        </div>

        {/* Content */}
        {activeView === "collectibles" && (
          <div className="grid grid-cols-2 gap-4">
            {inscriptions.map((inscription) => (
              <Card key={inscription.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <AspectRatio ratio={1}>
                    <img
                      src={inscription.content}
                      alt={typeof inscription.metadata === 'object' && inscription.metadata && 'title' in inscription.metadata 
                        ? String(inscription.metadata.title) 
                        : "Inscription"}
                      className="object-cover w-full h-full"
                    />
                  </AspectRatio>
                  <div className="p-2">
                    <h3 className="text-sm font-medium truncate">
                      {typeof inscription.metadata === 'object' && inscription.metadata && 'title' in inscription.metadata 
                        ? String(inscription.metadata.title) 
                        : "Inscription"}
                    </h3>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {activeView === "listings" && (
          <div className="space-y-4">
            <div className="font-medium mb-4">Pezuki on Doge</div>
            <div className="grid grid-cols-2 gap-4">
              <Card className="overflow-hidden bg-red-100/10">
                <CardContent className="p-4">
                  <AspectRatio ratio={1}>
                    <img
                      src="/pezuki.jpg"
                      alt="Pezuki NFT"
                      className="object-cover w-full h-full rounded-lg"
                    />
                  </AspectRatio>
                  <div className="mt-2">
                    <p className="text-sm font-medium">$280.86</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeView === "history" && (
          <div className="space-y-4">
            {[
              { type: "transfer", asset: "dory", hash: "44...7b" },
              { type: "receive", asset: "pepe", hash: "da...5e" },
              { type: "send", asset: "", hash: "7d...7a" }
            ].map((tx, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium capitalize">{tx.type}</div>
                      <div className="text-sm text-muted-foreground">
                        Asset: {tx.asset}
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">{tx.hash}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Navigation - Home button centered */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <Home className="h-5 w-5 mb-1" />
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
      
      {/* Send Inscription Dialog */}
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="dark:text-primary text-xl font-bold">Send Doginal</DialogTitle>
            <DialogDescription className="dark:text-primary/70">
              Transfer your Doginal inscription to another wallet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 p-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendInscription" className="text-lg font-medium text-amber-900 dark:text-amber-400">Inscription ID</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Inscription ID",
                      description: "The unique identifier of the Doginal inscription you want to send. This ID represents the specific digital asset on the Dogecoin blockchain.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Select which Doginal inscription to send</p>
              <Input
                id="sendInscription"
                value={sendData.inscription}
                onChange={(e) => setSendData({ ...sendData, inscription: e.target.value })}
                placeholder="e.g., 1a2b3c4d5e6f7g8h9i0j"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendAddress" className="text-lg font-medium text-amber-900 dark:text-amber-400">Recipient Address</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Recipient Address",
                      description: "Enter the Dogecoin wallet address of the person you're sending the inscription to. Double-check this address as transactions cannot be reversed once sent.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">The wallet address that will receive the inscription</p>
              <Input
                id="sendAddress"
                value={sendData.recipientAddress}
                onChange={(e) => setSendData({ ...sendData, recipientAddress: e.target.value })}
                placeholder="DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendFeeRate" className="text-lg font-medium text-amber-900 dark:text-amber-400">Network Fee</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Network Fee",
                      description: "The fee paid to miners to process your transaction on the Dogecoin blockchain. Higher fees can result in faster confirmation times.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Transaction fee rate in DOGE/kB</p>
              <Input
                id="sendFeeRate"
                value={sendData.feeRate}
                onChange={(e) => setSendData({ ...sendData, feeRate: e.target.value })}
                placeholder="0.042"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <Button
              className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white p-6 text-lg font-bold mt-4"
              onClick={() => {
                setLoading(true);
                // Simulate sending
                setTimeout(() => {
                  setLoading(false);
                  setSendDialogOpen(false);
                  toast({
                    title: "Success",
                    description: "Inscription sent successfully!",
                  });
                }, 2000);
              }}
              disabled={loading || !sendData.inscription || !sendData.recipientAddress}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Inscription"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Inscribe Doginal Dialog */}
      <Dialog open={inscribeDialogOpen} onOpenChange={setInscribeDialogOpen}>
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="dark:text-primary text-xl font-bold">File Inscription</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 p-2">
            {/* File Upload Area */}
            <div className="border-2 border-dashed border-amber-400 dark:border-amber-700 rounded-lg p-6 text-center cursor-pointer bg-[#F8EED8]/50 dark:bg-[#483000]/50 hover:bg-[#F8EED8] dark:hover:bg-[#483000]/70 transition-colors">
              <label htmlFor="fileUpload" className="cursor-pointer flex flex-col items-center">
                <Upload className="h-10 w-10 text-amber-600 dark:text-amber-400 mb-2" />
                <p className="text-amber-800 dark:text-amber-300 font-medium">Click to select files, or drop your files here</p>
                <p className="text-sm text-amber-700 dark:text-amber-500 mt-2">Maximum 2500 files, if you want to inscribe more please split them into few batches</p>
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">Recommended: Keep files under 65kb and images at 500x500px for best compatibility</p>
                <input 
                  id="fileUpload" 
                  type="file" 
                  multiple 
                  className="hidden" 
                  onChange={(e) => setInscribeData({...inscribeData, files: e.target.files})}
                />
              </label>
            </div>
            
            {/* Recipient Address */}
            <div className="space-y-1.5">
              <Label htmlFor="inscribeAddress" className="text-lg font-medium text-amber-900 dark:text-amber-400">Recipient Address</Label>
              <Input
                id="inscribeAddress"
                value={inscribeData.recipientAddress}
                onChange={(e) => setInscribeData({ ...inscribeData, recipientAddress: e.target.value })}
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            {/* Fee Options */}
            <div className="space-y-1.5">
              <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Network fee:</Label>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <Button
                  type="button"
                  variant={!inscribeData.useCustomFee ? "default" : "outline"}
                  className={!inscribeData.useCustomFee 
                    ? "bg-amber-500 hover:bg-amber-600 text-white dark:bg-amber-600 dark:hover:bg-amber-700"
                    : "border-amber-500 text-amber-700 dark:border-amber-600 dark:text-amber-400"
                  }
                  onClick={() => setInscribeData({...inscribeData, useCustomFee: false})}
                >
                  <div className="text-center w-full">
                    <div>Recommended</div>
                    <div className="text-sm">0.042 doge/kB</div>
                  </div>
                </Button>
                <Button
                  type="button"
                  variant={inscribeData.useCustomFee ? "default" : "outline"}
                  className={inscribeData.useCustomFee 
                    ? "bg-amber-500 hover:bg-amber-600 text-white dark:bg-amber-600 dark:hover:bg-amber-700"
                    : "border-amber-500 text-amber-700 dark:border-amber-600 dark:text-amber-400"
                  }
                  onClick={() => setInscribeData({...inscribeData, useCustomFee: true})}
                >
                  <div className="text-center w-full">
                    <div>Custom</div>
                    <div className="text-sm">Set your own rate</div>
                  </div>
                </Button>
              </div>
              
              {inscribeData.useCustomFee && (
                <div className="mt-3">
                  <Input
                    type="number"
                    step="0.001"
                    value={inscribeData.feeRate}
                    onChange={(e) => setInscribeData({...inscribeData, feeRate: e.target.value})}
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200"
                  />
                </div>
              )}
            </div>
            
            <Button
              className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white p-6 text-lg font-bold mt-4"
              onClick={() => {
                setLoading(true);
                // Simulate inscription
                setTimeout(() => {
                  setLoading(false);
                  setInscribeDialogOpen(false);
                  toast({
                    title: "Success",
                    description: "Files inscribed successfully!",
                  });
                }, 2000);
              }}
              disabled={loading || !inscribeData.files}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Inscribing...
                </>
              ) : (
                "Inscribe"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}