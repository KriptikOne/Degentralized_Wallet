import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { type Inscription } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Download, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type View = "collectibles" | "listings" | "history";

export default function Inscriptions() {
  const [activeView, setActiveView] = useState<View>("collectibles");
  const { data: inscriptions = [], isLoading } = useQuery<Inscription[]>({
    queryKey: ["/api/wallets/1/inscriptions"],
  });

  if (isLoading) {
    return <div>Loading inscriptions...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Balance Display */}
      <div className="text-center">
        <h1 className="text-4xl font-bold">$6,794.55</h1>
        <p className="text-green-500 flex items-center justify-center gap-1">
          <ArrowUpDown className="h-4 w-4" />
          +$39.76
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4">
        <Button variant="outline" className="flex-1 max-w-[120px]">
          Gallery
        </Button>
        <Button variant="outline" className="flex-1 max-w-[120px]">
          <Download className="mr-2 h-4 w-4" />
          Receive
        </Button>
        <Button variant="outline" className="flex-1 max-w-[120px]">
          Trade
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
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                <div className="p-4">
                  <h3 className="font-medium">{inscription.metadata?.title}</h3>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {activeView === "listings" && (
        <div className="space-y-4">
          <div className="font-medium mb-4">Pezuki on Doge</div>
          <div className="grid gap-4 md:grid-cols-2">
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
  );
}