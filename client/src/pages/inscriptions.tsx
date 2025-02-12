import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { type Inscription } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Download, Send } from "lucide-react";
import { cn, isMagicNumber, formatPNL } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import confetti from 'canvas-confetti';

type View = "collectibles" | "listings" | "history";

export default function Inscriptions() {
  const [, navigate] = useLocation();
  const [activeView, setActiveView] = useState<View>("collectibles");
  const [isBlinking, setIsBlinking] = useState(false);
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
          <Button variant="outline" className="flex-1 max-w-[120px]">
            <Send className="mr-2 h-4 w-4" />
            Send
          </Button>
          <Button variant="outline" className="flex-1 max-w-[120px]">
            <Download className="mr-2 h-4 w-4" />
            Receive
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
                      alt={inscription.metadata?.title || "Inscription"}
                      className="object-cover w-full h-full"
                    />
                  </AspectRatio>
                  <div className="p-2">
                    <h3 className="text-sm font-medium truncate">{inscription.metadata?.title}</h3>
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

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="grid grid-cols-5 gap-1 p-2">
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Wallet</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Collect</span>
          </button>
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <span className="text-xs">Home</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Trade</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <span className="text-xs">Discover</span>
          </button>
        </div>
      </div>
    </div>
  );
}