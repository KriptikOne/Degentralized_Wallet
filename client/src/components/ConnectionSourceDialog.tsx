import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Shield, Database, Wallet } from 'lucide-react';

type ConnectionSource = 'node' | 'snap' | 'reconnect';

interface ConnectionSourceDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectSource: (source: ConnectionSource) => void;
}

export function ConnectionSourceDialog({
  isOpen,
  onOpenChange,
  onSelectSource
}: ConnectionSourceDialogProps) {
  const [selectedSource, setSelectedSource] = useState<ConnectionSource>('reconnect');
  const [hasNodeCache, setHasNodeCache] = useState(false);
  const [hasSnapCache, setHasSnapCache] = useState(false);

  // Check for available cached connections
  useEffect(() => {
    const checkCachedSources = () => {
      // Check if Node data is cached
      const hasNodeData = localStorage.getItem('doge_node_cache') === 'true';
      setHasNodeCache(hasNodeData);

      // Check if Snap data is cached
      const hasSnapData = localStorage.getItem('doge_snap_cache') === 'true';
      setHasSnapCache(hasSnapData);

      // Default selection logic
      if (hasNodeData && !hasSnapData) {
        setSelectedSource('node');
      } else if (!hasNodeData && hasSnapData) {
        setSelectedSource('snap');
      } else {
        setSelectedSource('reconnect');
      }
    };

    if (isOpen) {
      checkCachedSources();
    }
  }, [isOpen]);

  const handleContinue = () => {
    onSelectSource(selectedSource);
    onOpenChange(false);
  };

  // If there's no cached data at all, don't show this dialog
  if (!hasNodeCache && !hasSnapCache && isOpen) {
    onOpenChange(false);
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-yellow-500" />
            Wallet Connection
          </DialogTitle>
          <DialogDescription>
            Choose how you want to use your wallet in this session.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <RadioGroup
            value={selectedSource}
            onValueChange={(value) => setSelectedSource(value as ConnectionSource)}
            className="space-y-4"
          >
            {hasNodeCache && (
              <div className="flex items-start space-x-3 border rounded-md p-3 hover:bg-muted/50 transition-colors">
                <RadioGroupItem value="node" id="node" className="mt-1" />
                <div className="grid gap-1.5">
                  <Label htmlFor="node" className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-blue-500" />
                    Use Node cached data
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Use your previously connected Node wallet data without reconnecting.
                  </p>
                </div>
              </div>
            )}

            {hasSnapCache && (
              <div className="flex items-start space-x-3 border rounded-md p-3 hover:bg-muted/50 transition-colors">
                <RadioGroupItem value="snap" id="snap" className="mt-1" />
                <div className="grid gap-1.5">
                  <Label htmlFor="snap" className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-blue-500" />
                    Use MetaMask Snap cached data
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Use your previously connected MetaMask Snap wallet data without reconnecting.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start space-x-3 border rounded-md p-3 hover:bg-muted/50 transition-colors">
              <RadioGroupItem value="reconnect" id="reconnect" className="mt-1" />
              <div className="grid gap-1.5">
                <Label htmlFor="reconnect" className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-green-500" />
                  Reconnect wallet
                </Label>
                <p className="text-sm text-muted-foreground">
                  Establish a fresh connection to your wallet for the most up-to-date information.
                </p>
              </div>
            </div>
          </RadioGroup>
        </div>

        <DialogFooter>
          <Button onClick={handleContinue} className="w-full">Continue</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}