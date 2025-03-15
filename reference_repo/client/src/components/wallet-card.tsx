import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type Wallet } from "@shared/schema";
import { Send, QrCode } from "lucide-react";

interface WalletCardProps {
  wallet: Wallet;
}

export default function WalletCard({ wallet }: WalletCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{wallet.name}</span>
          <span className="text-xl font-mono">{wallet.balance} DOGE</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <div className="text-sm text-muted-foreground">Address</div>
          <div className="font-mono text-sm break-all">{wallet.address}</div>
        </div>
        
        <div className="flex gap-4">
          <Button variant="outline" className="w-full" onClick={() => alert("Send functionality would go here")}>
            <Send className="mr-2 h-4 w-4" />
            Send
          </Button>
          <Button variant="outline" className="w-full" onClick={() => alert("Receive functionality would go here")}>
            <QrCode className="mr-2 h-4 w-4" />
            Receive
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
