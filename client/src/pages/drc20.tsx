import { Card } from "@/components/ui/card";
import { SiDogecoin } from "react-icons/si";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Send, Plus, Upload } from "lucide-react";

export default function DRC20() {
  const [, navigate] = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-[#FDF6E3]">
      <div className="flex-1 container p-4 space-y-4 mb-16">
        {/* Balance Display */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold">Đ4,164.29</h1>
          <p className="text-red-500">↓ Đ846.38</p>
        </div>

        {/* Action Buttons - First Row */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button variant="outline" className="w-full">
            <Send className="mr-2 h-4 w-4" />
            Send DRC-20
          </Button>

          <Button variant="outline" className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            Deploy DRC-20
          </Button>
        </div>

        {/* Action Buttons - Second Row */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Button variant="outline" className="w-full">
            <Upload className="mr-2 h-4 w-4" />
            Mint DRC-20
          </Button>

          <Button variant="outline" className="w-full rounded-full">
            Swap DRC-20
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-4 border-b pb-2 mb-4">
          <button className="text-primary border-b-2 border-primary">DRC-20</button>
          <button className="text-muted-foreground" onClick={() => navigate("/dunes")}>Dunes</button>
        </div>

        {/* Token List */}
        <div className="space-y-4">
          {[
            { name: "Dogecoin", amount: "150", value: "Đ150.00", change: "+1.00%" },
            { name: "DOGI", amount: "200", value: "Đ4,300.00", change: "+3.45%" },
            { name: "DOGX", amount: "4,506", value: "Đ1,200.56", change: "+7.05%" },
            { name: "PEPE", amount: "0", value: "Đ560.98", change: "+2.50%" }
          ].map((token) => (
            <div key={token.name} className="flex items-center justify-between p-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <SiDogecoin className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">{token.name}</h3>
                  <p className="text-sm text-muted-foreground">{token.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold">{token.value}</p>
                <p className="text-sm text-green-500">{token.change}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}