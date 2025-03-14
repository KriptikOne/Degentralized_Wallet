import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useExchangeRate, useFeeRate } from "@/lib/rate-service";

export function RateDisplayDemo() {
  const { rate: exchangeRate, isLoading: isExchangeRateLoading, update: updateExchangeRate, convert } = useExchangeRate();
  const { rate: feeRate, isLoading: isFeeRateLoading, update: updateFeeRate, calculateFee } = useFeeRate();
  
  const [dogeAmount, setDogeAmount] = useState(1000);
  const [txSize, setTxSize] = useState(256); // Average transaction size in bytes
  
  // Format number to have at most 8 decimal places
  const formatDoge = (amount: number) => {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 8
    });
  };
  
  // Format USD with 2 decimal places
  const formatUsd = (amount: number) => {
    return amount.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };
  
  // Calculate fees
  const calculatedFee = calculateFee(txSize);
  const feeInUsd = convert.dogeToUsd(calculatedFee);
  
  // Doge to USD
  const dogeInUsd = convert.dogeToUsd(dogeAmount);
  
  // Generate sample transaction sizes
  const transactionSizes = [
    { name: "Simple Send", size: 192, description: "Simple send to another address" },
    { name: "Multi-input", size: 384, description: "Transaction with multiple inputs" },
    { name: "Multi-output", size: 224, description: "Send to multiple recipients" },
    { name: "Inscription", size: 1024, description: "With inscription data" },
    { name: "DRC-20", size: 512, description: "DRC-20 token transfer" }
  ];
  
  return (
    <Card className="w-full max-w-xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Dogecoin Rate Information</span>
          <Badge variant="outline" className="ml-2">Live</Badge>
        </CardTitle>
        <CardDescription>
          Current exchange and fee rates from the Dogecoin network
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Exchange Rate */}
        <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
          <div>
            <h3 className="text-sm font-medium">Exchange Rate:</h3>
            <div className="flex items-baseline">
              {isExchangeRateLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <p className="text-2xl font-bold">${exchangeRate.toFixed(4)}</p>
              )}
              <span className="text-xs ml-2 text-muted-foreground">per DOGE</span>
            </div>
          </div>
          <Button 
            size="sm"
            variant="outline"
            onClick={() => updateExchangeRate()}
            disabled={isExchangeRateLoading}
          >
            {isExchangeRateLoading ? "Updating..." : "Refresh"}
          </Button>
        </div>
        
        {/* Fee Rate */}
        <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
          <div>
            <h3 className="text-sm font-medium">Network Fee Rate:</h3>
            <div className="flex items-baseline">
              {isFeeRateLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <p className="text-2xl font-bold">{feeRate.toFixed(4)}</p>
              )}
              <span className="text-xs ml-2 text-muted-foreground">DOGE/kB</span>
            </div>
          </div>
          <Button 
            size="sm"
            variant="outline"
            onClick={() => updateFeeRate()}
            disabled={isFeeRateLoading}
          >
            {isFeeRateLoading ? "Updating..." : "Refresh"}
          </Button>
        </div>
        
        {/* Conversion Example */}
        <div className="mt-4 p-3 border rounded-lg">
          <h3 className="text-sm font-medium mb-2">Conversion Example:</h3>
          <div className="flex justify-between mb-2">
            <span>{formatDoge(dogeAmount)} DOGE</span>
            <span>≈ {formatUsd(dogeInUsd)}</span>
          </div>
          <div className="flex flex-col gap-2">
            <input
              type="range"
              min="10"
              max="10000"
              step="10"
              value={dogeAmount}
              onChange={(e) => setDogeAmount(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>10 DOGE</span>
              <span>10,000 DOGE</span>
            </div>
          </div>
        </div>
        
        {/* Fee Calculation */}
        <div className="mt-4 p-3 border rounded-lg">
          <h3 className="text-sm font-medium mb-2">Fee Example:</h3>
          <div className="grid grid-cols-3 gap-1 mb-2">
            <span className="col-span-1 text-sm">Transaction Size:</span>
            <span className="col-span-2 text-sm font-medium">{txSize} bytes</span>
            
            <span className="col-span-1 text-sm">Fee in DOGE:</span>
            <span className="col-span-2 text-sm font-medium">{formatDoge(calculatedFee)} DOGE</span>
            
            <span className="col-span-1 text-sm">Fee in USD:</span>
            <span className="col-span-2 text-sm font-medium">{formatUsd(feeInUsd)}</span>
          </div>
          
          <div className="grid grid-cols-3 gap-2 mt-3">
            {transactionSizes.map((tx) => (
              <Button 
                key={tx.name}
                variant={txSize === tx.size ? "default" : "outline"}
                size="sm"
                onClick={() => setTxSize(tx.size)}
                className="text-xs h-10"
                title={tx.description}
              >
                {tx.name}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="text-xs text-muted-foreground">
        <div className="w-full flex justify-between">
          <span>Rates update automatically in the background</span>
          <span>Last update: {new Date().toLocaleTimeString()}</span>
        </div>
      </CardFooter>
    </Card>
  );
}