import { useQuery } from "@tanstack/react-query";
import { SiDogecoin } from "react-icons/si";
import { Send, Download, ShoppingCart, QrCode, Bot, Image, Coins, Contact as ContactIcon } from "lucide-react";
import { type Wallet, type Transaction, type Contact } from "@shared/schema";
import { useLocation } from "wouter";

export default function Home() {
  const [, navigate] = useLocation();
  const { data: wallets = [], isLoading: walletsLoading } = useQuery<Wallet[]>({
    queryKey: ["/api/wallets"],
  });

  const { data: transactions = [], isLoading: txLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/wallets/1/transactions"],
    enabled: wallets.length > 0,
  });

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  if (walletsLoading || txLoading) {
    return <div>Loading...</div>;
  }

  const mainWallet = wallets[0];
  const getContactName = (address: string) => {
    const contact = contacts.find(c => c.address === address);
    return contact ? contact.name : address;
  };

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 max-w-md mx-auto space-y-8 mb-20">
        <div className="text-center space-y-4">
          <SiDogecoin className="h-24 w-24 mx-auto text-primary" />
          <div>
            <h1 className="text-4xl font-bold text-primary">
              Ð{mainWallet?.balance.toFixed(3) || "0.000"}
            </h1>
            <p className="text-muted-foreground">
              ${((mainWallet?.balance || 0) * 0.252).toFixed(2)} USD
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {[
            { icon: Send, label: "Send", onClick: () => alert("Send") },
            { icon: Download, label: "Receive", onClick: () => alert("Receive") },
            { icon: ShoppingCart, label: "Buy", onClick: () => alert("Buy") },
            { icon: QrCode, label: "Scan", onClick: () => alert("Scan") },
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-4 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="bg-primary/10 p-3 rounded-full mb-2">
                <Icon className="h-6 w-6 text-primary" />
              </div>
              <span className="text-sm">{label}</span>
            </button>
          ))}
        </div>

        <div className="space-y-2 bg-[#F5DEB3]/50 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-black">Transactions</h2>
            <button className="text-sm text-primary">See All</button>
          </div>
          <div className="space-y-4">
            {transactions.map((tx, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-[#F5DEB3]/30">
                <div className="flex flex-col">
                  <h3 className="font-medium text-black">{getContactName(tx.toAddress)}</h3>
                  <p className="text-sm text-black/70">{new Date(tx.timestamp).toLocaleDateString()}</p>
                </div>
                <div className={`px-3 py-1 rounded-full ${
                  tx.type === 'receive' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                }`}>
                  {tx.type === 'receive' ? '+' : '-'}{tx.amount} DOGE
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1 p-2">
          {[
            { icon: ContactIcon, label: "Contacts", onClick: () => navigate("/contacts") },
            { icon: Bot, label: "DogeSeekAI", onClick: () => navigate("/ai-chat") },
            { icon: Image, label: "Doginal NFTs", onClick: () => navigate("/inscriptions") },
            { icon: Coins, label: "Tokens", onClick: () => navigate("/tokens") }
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-2 hover:bg-muted/50 rounded-lg transition-colors"
            >
              <Icon className="h-5 w-5 mb-1" />
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}