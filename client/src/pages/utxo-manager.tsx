import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useWallet } from '@/contexts/wallet-context';
import { utxoService, UTXO, UTXOStats } from '@/lib/utxo-service';
import { useToast } from '@/hooks/use-toast';
import {
  Package, Lock, Unlock, Download, RefreshCw, AlertTriangle, 
  CheckCircle2, Coins, TrendingUp, Layers, Info
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function UTXOManager() {
  const { address, isConnected } = useWallet();
  const { toast } = useToast();
  
  const [utxos, setUtxos] = useState<UTXO[]>([]);
  const [stats, setStats] = useState<UTXOStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedUTXOs, setSelectedUTXOs] = useState<Set<string>>(new Set());
  const [showConsolidateDialog, setShowConsolidateDialog] = useState(false);
  const [isConsolidating, setIsConsolidating] = useState(false);
  
  // Load UTXOs
  const loadUTXOs = async () => {
    if (!address) return;
    
    setIsLoading(true);
    try {
      const fetchedUTXOs = await utxoService.getUTXOsWithLockStatus(address);
      setUtxos(fetchedUTXOs);
      
      const calculatedStats = utxoService.calculateStats(fetchedUTXOs);
      setStats(calculatedStats);
      
      toast({
        title: "UTXOs Loaded",
        description: `Found ${fetchedUTXOs.length} unspent outputs`,
      });
    } catch (error) {
      console.error('Failed to load UTXOs:', error);
      toast({
        title: "Error",
        description: "Failed to load UTXOs",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    if (isConnected && address) {
      loadUTXOs();
    }
  }, [isConnected, address]);
  
  // Toggle UTXO selection
  const toggleUTXO = (txid: string, vout: number) => {
    const key = `${txid}:${vout}`;
    const newSelected = new Set(selectedUTXOs);
    
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    
    setSelectedUTXOs(newSelected);
  };
  
  // Lock/unlock UTXO
  const toggleLock = (utxo: UTXO) => {
    if (utxo.locked) {
      utxoService.unlockUTXO(utxo.txid, utxo.vout);
    } else {
      utxoService.lockUTXO(utxo.txid, utxo.vout);
    }
    
    loadUTXOs(); // Refresh
    
    toast({
      title: utxo.locked ? "UTXO Unlocked" : "UTXO Locked",
      description: `${utxo.txid.substring(0, 8)}...${utxo.txid.substring(56)}:${utxo.vout}`,
    });
  };
  
  // Export UTXOs
  const handleExport = () => {
    utxoService.downloadUTXOs(utxos, address);
    toast({
      title: "UTXOs Exported",
      description: "Downloaded as JSON file",
    });
  };
  
  // Consolidate selected UTXOs
  const handleConsolidate = async () => {
    const selected = utxos.filter(u => {
      const key = `${u.txid}:${u.vout}`;
      return selectedUTXOs.has(key);
    });
    
    if (selected.length < 2) {
      toast({
        title: "Error",
        description: "Select at least 2 UTXOs to consolidate",
        variant: "destructive",
      });
      return;
    }
    
    setIsConsolidating(true);
    try {
      const result = await utxoService.consolidateUTXOs(selected, address);
      
      toast({
        title: "Consolidation Successful",
        description: `TX: ${result.txid}. Fee: ${result.fee} DOGE`,
      });
      
      setShowConsolidateDialog(false);
      setSelectedUTXOs(new Set());
      
      // Refresh after a delay
      setTimeout(loadUTXOs, 3000);
    } catch (error) {
      console.error('Consolidation failed:', error);
      toast({
        title: "Consolidation Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsConsolidating(false);
    }
  };
  
  // Get consolidation recommendation
  const recommendation = stats ? utxoService.getConsolidationRecommendation(utxos) : null;
  
  if (!isConnected) {
    return (
      <div className="container mx-auto py-8">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Wallet Not Connected</AlertTitle>
          <AlertDescription>
            Please connect your wallet to manage UTXOs.
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">UTXO Manager</h1>
          <p className="text-muted-foreground mt-1">
            Advanced coin control and UTXO management
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={loadUTXOs} disabled={isLoading} variant="outline">
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={handleExport} disabled={utxos.length === 0} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total UTXOs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">{stats.totalUTXOs}</div>
                <Package className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.totalValue.toFixed(8)} DOGE total
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Spendable</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold text-green-600">{stats.spendableUTXOs}</div>
                <Coins className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.spendableValue.toFixed(8)} DOGE
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Locked</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">{stats.lockedUTXOs}</div>
                <Lock className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.inscriptionUTXOs} with inscriptions
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Dust UTXOs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold text-orange-600">{stats.dustUTXOs}</div>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Below 0.001 DOGE
              </p>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Consolidation Recommendation */}
      {recommendation && recommendation.shouldConsolidate && (
        <Alert>
          <TrendingUp className="h-4 w-4" />
          <AlertTitle>Consolidation Recommended</AlertTitle>
          <AlertDescription>
            {recommendation.reason}
            <br />
            <span className="text-sm">Estimated savings: {recommendation.estimatedSavings.toFixed(8)} DOGE in future fees</span>
          </AlertDescription>
        </Alert>
      )}
      
      {/* Selected Actions */}
      {selectedUTXOs.size > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{selectedUTXOs.size} UTXO(s) selected</p>
                <p className="text-sm text-muted-foreground">
                  Total: {utxos
                    .filter(u => selectedUTXOs.has(`${u.txid}:${u.vout}`))
                    .reduce((sum, u) => sum + u.amount, 0)
                    .toFixed(8)} DOGE
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setSelectedUTXOs(new Set())} variant="outline">
                  Clear Selection
                </Button>
                <Button onClick={() => setShowConsolidateDialog(true)}>
                  <Layers className="h-4 w-4 mr-2" />
                  Consolidate
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* UTXO Table */}
      <Card>
        <CardHeader>
          <CardTitle>Unspent Transaction Outputs</CardTitle>
          <CardDescription>
            Select UTXOs to consolidate or lock them to prevent spending
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">Loading UTXOs...</p>
            </div>
          ) : utxos.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-12 w-12 mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">No UTXOs found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Select</TableHead>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Confirmations</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {utxos.map((utxo) => {
                  const key = `${utxo.txid}:${utxo.vout}`;
                  const isSelected = selectedUTXOs.has(key);
                  
                  return (
                    <TableRow key={key} className={isSelected ? 'bg-muted/50' : ''}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleUTXO(utxo.txid, utxo.vout)}
                          className="h-4 w-4"
                          disabled={utxo.locked || !!utxo.inscription}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {utxo.txid.substring(0, 8)}...{utxo.txid.substring(56)}:{utxo.vout}
                      </TableCell>
                      <TableCell className="font-medium">
                        {utxo.amount.toFixed(8)} DOGE
                      </TableCell>
                      <TableCell>
                        {utxo.confirmations}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {utxo.locked && <Badge variant="secondary"><Lock className="h-3 w-3" /></Badge>}
                          {utxo.inscription && <Badge variant="outline">Inscription</Badge>}
                          {utxo.amount < 0.001 && <Badge variant="destructive">Dust</Badge>}
                          {utxo.spendable && !utxo.locked && !utxo.inscription && (
                            <Badge variant="default"><CheckCircle2 className="h-3 w-3" /></Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toggleLock(utxo)}
                          disabled={!!utxo.inscription}
                        >
                          {utxo.locked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      
      {/* Consolidate Dialog */}
      <Dialog open={showConsolidateDialog} onOpenChange={setShowConsolidateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Consolidate UTXOs</DialogTitle>
            <DialogDescription>
              This will combine {selectedUTXOs.size} UTXOs into a single output, reducing future transaction fees.
            </DialogDescription>
          </DialogHeader>
          
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Transaction Details</AlertTitle>
            <AlertDescription>
              • Selected UTXOs: {selectedUTXOs.size}
              <br />
              • Total value: {utxos
                .filter(u => selectedUTXOs.has(`${u.txid}:${u.vout}`))
                .reduce((sum, u) => sum + u.amount, 0)
                .toFixed(8)} DOGE
              <br />
              • Estimated fee: ~{(selectedUTXOs.size * 0.00001).toFixed(8)} DOGE
            </AlertDescription>
          </Alert>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConsolidateDialog(false)}
              disabled={isConsolidating}
            >
              Cancel
            </Button>
            <Button onClick={handleConsolidate} disabled={isConsolidating}>
              {isConsolidating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Consolidating...
                </>
              ) : (
                <>
                  <Layers className="h-4 w-4 mr-2" />
                  Consolidate
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
