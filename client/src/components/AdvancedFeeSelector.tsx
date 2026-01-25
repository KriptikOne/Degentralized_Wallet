import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Zap, Clock, Gauge, Info, TrendingUp, AlertCircle
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export interface FeeEstimate {
  satoshisPerByte: number;
  totalFee: number; // in DOGE
  confirmationTime: string;
  priority: 'slow' | 'medium' | 'fast' | 'custom';
}

interface AdvancedFeeSelectorProps {
  transactionSize?: number; // in bytes
  onFeeChange?: (fee: FeeEstimate) => void;
  defaultPriority?: 'slow' | 'medium' | 'fast';
}

export function AdvancedFeeSelector({ 
  transactionSize = 250, 
  onFeeChange,
  defaultPriority = 'medium'
}: AdvancedFeeSelectorProps) {
  const { toast } = useToast();
  const [priority, setPriority] = useState<'slow' | 'medium' | 'fast' | 'custom'>(defaultPriority);
  const [customFeeRate, setCustomFeeRate] = useState<number>(1);
  const [estimatedFees, setEstimatedFees] = useState<Record<string, FeeEstimate>>({});
  const [isLoading, setIsLoading] = useState(false);

  // Dogecoin fee rate recommendations (satoshis per byte)
  // Note: These are baseline recommendations and should ideally be fetched from
  // a fee estimation API or configured based on network conditions
  const feeRates = {
    slow: 0.5,      // ~30+ minutes
    medium: 1.0,    // ~10-15 minutes (recommended for most transactions)
    fast: 2.0,      // ~5 minutes
  };

  // Calculate fee in DOGE
  const calculateFee = (satoshisPerByte: number, sizeInBytes: number): number => {
    const satoshis = satoshisPerByte * sizeInBytes;
    return satoshis / 100000000; // Convert satoshis to DOGE
  };

  // Fetch current fee rates from network (in a real app)
  const fetchFeeRates = async () => {
    setIsLoading(true);
    try {
      // In a real implementation, this would call the fee rate API
      // For now, we'll use the predefined rates
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API call

      const estimates: Record<string, FeeEstimate> = {
        slow: {
          satoshisPerByte: feeRates.slow,
          totalFee: calculateFee(feeRates.slow, transactionSize),
          confirmationTime: '~30-60 minutes',
          priority: 'slow'
        },
        medium: {
          satoshisPerByte: feeRates.medium,
          totalFee: calculateFee(feeRates.medium, transactionSize),
          confirmationTime: '~10-15 minutes',
          priority: 'medium'
        },
        fast: {
          satoshisPerByte: feeRates.fast,
          totalFee: calculateFee(feeRates.fast, transactionSize),
          confirmationTime: '~5-10 minutes',
          priority: 'fast'
        }
      };

      setEstimatedFees(estimates);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch fee estimates",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Update fee estimates when transaction size changes
  useEffect(() => {
    fetchFeeRates();
  }, [transactionSize]);

  // Notify parent component of fee change
  useEffect(() => {
    if (onFeeChange) {
      let currentFee: FeeEstimate;
      
      if (priority === 'custom') {
        currentFee = {
          satoshisPerByte: customFeeRate,
          totalFee: calculateFee(customFeeRate, transactionSize),
          confirmationTime: 'Variable',
          priority: 'custom'
        };
      } else {
        currentFee = estimatedFees[priority] || estimatedFees['medium'];
      }
      
      if (currentFee) {
        onFeeChange(currentFee);
      }
    }
  }, [priority, customFeeRate, estimatedFees, transactionSize, onFeeChange]);

  const currentFee = priority === 'custom' 
    ? {
        satoshisPerByte: customFeeRate,
        totalFee: calculateFee(customFeeRate, transactionSize),
        confirmationTime: 'Variable',
        priority: 'custom' as const
      }
    : estimatedFees[priority];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="h-5 w-5 doge-glow-strong" />
          Advanced Fee Selector
        </CardTitle>
        <CardDescription>
          Choose your transaction priority and fee rate
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Transaction Info */}
        <div className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Transaction Size:</span>
          </div>
          <span className="font-semibold">{transactionSize} bytes</span>
        </div>

        {/* Priority Selection */}
        <div className="space-y-3">
          <Label>Priority Level</Label>
          <RadioGroup value={priority} onValueChange={(value: any) => setPriority(value)}>
            {/* Slow */}
            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="slow" id="slow" />
              <label htmlFor="slow" className="flex-1 cursor-pointer">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <div>
                      <p className="font-medium">Slow</p>
                      <p className="text-xs text-muted-foreground">
                        {estimatedFees.slow?.confirmationTime || 'Calculating...'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {estimatedFees.slow?.totalFee.toFixed(8) || '0.00000000'} DOGE
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {estimatedFees.slow?.satoshisPerByte || 0} sat/byte
                    </p>
                  </div>
                </div>
              </label>
            </div>

            {/* Medium */}
            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="medium" id="medium" />
              <label htmlFor="medium" className="flex-1 cursor-pointer">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-yellow-500" />
                    <div>
                      <p className="font-medium">Medium (Recommended)</p>
                      <p className="text-xs text-muted-foreground">
                        {estimatedFees.medium?.confirmationTime || 'Calculating...'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {estimatedFees.medium?.totalFee.toFixed(8) || '0.00000000'} DOGE
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {estimatedFees.medium?.satoshisPerByte || 0} sat/byte
                    </p>
                  </div>
                </div>
              </label>
            </div>

            {/* Fast */}
            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="fast" id="fast" />
              <label htmlFor="fast" className="flex-1 cursor-pointer">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-red-500" />
                    <div>
                      <p className="font-medium">Fast</p>
                      <p className="text-xs text-muted-foreground">
                        {estimatedFees.fast?.confirmationTime || 'Calculating...'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {estimatedFees.fast?.totalFee.toFixed(8) || '0.00000000'} DOGE
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {estimatedFees.fast?.satoshisPerByte || 0} sat/byte
                    </p>
                  </div>
                </div>
              </label>
            </div>

            {/* Custom */}
            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="custom" id="custom" />
              <label htmlFor="custom" className="flex-1 cursor-pointer">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="font-medium">Custom</p>
                      <p className="text-xs text-muted-foreground">Set your own fee rate</p>
                    </div>
                  </div>
                </div>
              </label>
            </div>
          </RadioGroup>
        </div>

        {/* Custom Fee Rate Selector */}
        {priority === 'custom' && (
          <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Custom Fee Rate (sat/byte)</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                        Higher fee rates result in faster confirmations but cost more.
                        Recommended: 0.5-2.0 sat/byte for Dogecoin
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="flex gap-2 items-center">
                <Slider
                  value={[customFeeRate]}
                  onValueChange={(value) => setCustomFeeRate(value[0])}
                  min={0.1}
                  max={10}
                  step={0.1}
                  className="flex-1"
                />
                <Input
                  type="number"
                  value={customFeeRate}
                  onChange={(e) => setCustomFeeRate(parseFloat(e.target.value) || 0.1)}
                  min={0.1}
                  max={10}
                  step={0.1}
                  className="w-24"
                />
              </div>
            </div>

            {/* Custom Fee Estimate */}
            <div className="p-3 bg-background rounded-lg border">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Estimated Total Fee:</span>
                <span className="font-semibold">
                  {calculateFee(customFeeRate, transactionSize).toFixed(8)} DOGE
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Confirmation Time:</span>
                <span className="text-sm text-muted-foreground">Variable</span>
              </div>
            </div>

            {/* Warning for very low fees */}
            {customFeeRate < 0.5 && (
              <div className="flex gap-2 items-start p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <AlertCircle className="h-4 w-4 text-yellow-500 mt-0.5" />
                <div className="text-xs">
                  <p className="font-medium text-yellow-600 dark:text-yellow-500">Low Fee Warning</p>
                  <p className="text-muted-foreground">
                    This fee rate is very low and may result in slow confirmations or transaction rejection.
                  </p>
                </div>
              </div>
            )}

            {/* Warning for very high fees */}
            {customFeeRate > 5 && (
              <div className="flex gap-2 items-start p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
                <div className="text-xs">
                  <p className="font-medium text-red-600 dark:text-red-500">High Fee Warning</p>
                  <p className="text-muted-foreground">
                    This fee rate is unusually high. Most Dogecoin transactions confirm with much lower fees.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Current Selection Summary */}
        {currentFee && (
          <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="font-medium">Selected Fee:</span>
              <Badge variant="default">{priority.toUpperCase()}</Badge>
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rate:</span>
                <span>{currentFee.satoshisPerByte} sat/byte</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Fee:</span>
                <span className="font-semibold">{currentFee.totalFee.toFixed(8)} DOGE</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Est. Time:</span>
                <span>{currentFee.confirmationTime}</span>
              </div>
            </div>
          </div>
        )}

        {/* Refresh Button */}
        <Button
          variant="outline"
          className="w-full"
          onClick={fetchFeeRates}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Clock className="mr-2 h-4 w-4 animate-spin" />
              Updating...
            </>
          ) : (
            <>
              <TrendingUp className="mr-2 h-4 w-4" />
              Refresh Fee Estimates
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
