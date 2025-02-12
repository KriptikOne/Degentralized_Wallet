import { useQuery } from "@tanstack/react-query";
import WalletCard from "@/components/wallet-card";
import TransactionList from "@/components/transaction-list";
import { type Wallet, type Transaction } from "@shared/schema";

export default function Home() {
  const { data: wallets = [], isLoading: walletsLoading } = useQuery<Wallet[]>({
    queryKey: ["/api/wallets"],
  });

  const { data: transactions = [], isLoading: txLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/wallets/1/transactions"],
    enabled: wallets.length > 0,
  });

  if (walletsLoading || txLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">My Wallets</h1>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {wallets.map((wallet) => (
          <WalletCard key={wallet.id} wallet={wallet} />
        ))}
      </div>

      <TransactionList transactions={transactions} />
    </div>
  );
}
