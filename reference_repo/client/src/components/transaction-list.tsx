import { type Transaction } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { format } from "date-fns";

interface TransactionListProps {
  transactions: Transaction[];
}

export default function TransactionList({ transactions }: TransactionListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Transactions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {transactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {tx.type === "send" ? (
                  <ArrowUpRight className="h-5 w-5 text-red-500" />
                ) : (
                  <ArrowDownRight className="h-5 w-5 text-green-500" />
                )}
                <div>
                  <div className="font-medium">
                    {tx.type === "send" ? "Sent" : "Received"} {tx.amount} DOGE
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {format(new Date(tx.timestamp), "MMM d, yyyy HH:mm")}
                  </div>
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                {tx.status}
              </div>
            </div>
          ))}
          
          {transactions.length === 0 && (
            <div className="text-center text-muted-foreground py-4">
              No transactions yet
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
