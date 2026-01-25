import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Database, Download, CheckCircle2, Clock, AlertCircle,
  TrendingUp, Server, HardDrive, RefreshCw, Zap, Info
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Checkpoint {
  blockHeight: number;
  blockHash: string;
  timestamp: number;
  verified: boolean;
  size: number; // in MB
}

interface SyncStatus {
  isSyncing: boolean;
  currentBlock: number;
  targetBlock: number;
  percentage: number;
  speed: number; // blocks per second
  estimatedTimeRemaining: number; // seconds
}

const SAMPLE_CHECKPOINTS: Checkpoint[] = [
  {
    blockHeight: 5000000,
    blockHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    timestamp: Date.now() - 86400000 * 30, // 30 days ago
    verified: true,
    size: 125,
  },
  {
    blockHeight: 4900000,
    blockHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    timestamp: Date.now() - 86400000 * 60, // 60 days ago
    verified: true,
    size: 118,
  },
  {
    blockHeight: 4800000,
    blockHash: '0x567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234',
    timestamp: Date.now() - 86400000 * 90, // 90 days ago
    verified: true,
    size: 112,
  },
  {
    blockHeight: 4700000,
    blockHash: '0xdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abc',
    timestamp: Date.now() - 86400000 * 120, // 120 days ago
    verified: true,
    size: 105,
  },
];

export default function CheckpointSync() {
  const { toast } = useToast();
  
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>(SAMPLE_CHECKPOINTS);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<Checkpoint | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isSyncing: false,
    currentBlock: 0,
    targetBlock: 0,
    percentage: 0,
    speed: 0,
    estimatedTimeRemaining: 0,
  });
  const [useCompression, setUseCompression] = useState(true);
  const [verifyBlocks, setVerifyBlocks] = useState(true);

  // Simulate sync progress
  useEffect(() => {
    if (syncStatus.isSyncing && syncStatus.currentBlock < syncStatus.targetBlock) {
      const interval = setInterval(() => {
        setSyncStatus(prev => {
          const blocksToAdd = Math.floor(Math.random() * 100) + 50; // 50-150 blocks per update
          const newCurrent = Math.min(prev.currentBlock + blocksToAdd, prev.targetBlock);
          const remaining = prev.targetBlock - newCurrent;
          const percentage = (newCurrent / prev.targetBlock) * 100;
          const speed = blocksToAdd / 0.5; // blocks per second
          const estimatedTime = remaining / speed;

          return {
            ...prev,
            currentBlock: newCurrent,
            percentage,
            speed,
            estimatedTimeRemaining: estimatedTime,
          };
        });
      }, 500);

      return () => clearInterval(interval);
    } else if (syncStatus.isSyncing && syncStatus.currentBlock >= syncStatus.targetBlock) {
      // Sync complete
      setSyncStatus(prev => ({ ...prev, isSyncing: false, percentage: 100 }));
      toast({
        title: "Sync Complete",
        description: `Successfully synced to block ${syncStatus.targetBlock}`,
      });
    }
  }, [syncStatus.isSyncing, syncStatus.currentBlock, syncStatus.targetBlock, toast]);

  // Start syncing from a checkpoint
  const startSync = (checkpoint: Checkpoint) => {
    setSelectedCheckpoint(checkpoint);
    setSyncStatus({
      isSyncing: true,
      currentBlock: checkpoint.blockHeight - 1000, // Start a bit before checkpoint
      targetBlock: checkpoint.blockHeight,
      percentage: 0,
      speed: 0,
      estimatedTimeRemaining: 0,
    });
    
    toast({
      title: "Sync Started",
      description: `Starting sync from block ${checkpoint.blockHeight}`,
    });
  };

  // Stop syncing
  const stopSync = () => {
    setSyncStatus(prev => ({ ...prev, isSyncing: false }));
    toast({
      title: "Sync Stopped",
      description: "Blockchain sync has been paused",
    });
  };

  // Format time remaining
  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${Math.floor(seconds)}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  // Format block height with commas
  const formatBlockHeight = (height: number): string => {
    return height.toLocaleString();
  };

  // Calculate days ago
  const daysAgo = (timestamp: number): number => {
    return Math.floor((Date.now() - timestamp) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="min-h-screen pb-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-6 w-6 doge-glow-strong" />
            Checkpoint Sync System
          </CardTitle>
          <CardDescription>
            Fast blockchain synchronization using verified checkpoints
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Sync Status Card */}
          {syncStatus.isSyncing && (
            <Card className="border-primary/50 bg-primary/5">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Syncing...
                  </h3>
                  <Button variant="outline" size="sm" onClick={stopSync}>
                    Stop
                  </Button>
                </div>
                
                <Progress value={syncStatus.percentage} className="h-2" />
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Current Block</p>
                    <p className="font-semibold">{formatBlockHeight(syncStatus.currentBlock)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Target Block</p>
                    <p className="font-semibold">{formatBlockHeight(syncStatus.targetBlock)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Speed</p>
                    <p className="font-semibold">{syncStatus.speed.toFixed(1)} blocks/s</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Time Remaining</p>
                    <p className="font-semibold">{formatTime(syncStatus.estimatedTimeRemaining)}</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-2 border-t">
                  <span className="text-sm text-muted-foreground">Progress</span>
                  <span className="text-sm font-semibold">{syncStatus.percentage.toFixed(1)}%</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Available Checkpoints */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Available Checkpoints</h3>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>

            <div className="space-y-2">
              {checkpoints.map((checkpoint) => (
                <Card 
                  key={checkpoint.blockHeight}
                  className={`hover:shadow-md transition-shadow ${
                    selectedCheckpoint?.blockHeight === checkpoint.blockHeight 
                      ? 'border-primary' 
                      : ''
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-lg">
                            Block {formatBlockHeight(checkpoint.blockHeight)}
                          </h4>
                          {checkpoint.verified && (
                            <Badge variant="default" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Verified
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {daysAgo(checkpoint.timestamp)} days ago
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => startSync(checkpoint)}
                        disabled={syncStatus.isSyncing}
                      >
                        <Zap className="h-4 w-4 mr-2" />
                        Sync
                      </Button>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Block Hash:</span>
                        <span className="font-mono text-xs">
                          {checkpoint.blockHash.slice(0, 10)}...{checkpoint.blockHash.slice(-8)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Checkpoint Size:</span>
                        <span className="font-semibold">{checkpoint.size} MB</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Date:</span>
                        <span>{new Date(checkpoint.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Sync Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Sync Options</CardTitle>
              <CardDescription>Configure checkpoint synchronization behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <p className="font-medium">Enable Compression</p>
                  <p className="text-sm text-muted-foreground">Reduce bandwidth usage</p>
                </div>
                <Button
                  variant={useCompression ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUseCompression(!useCompression)}
                >
                  {useCompression ? "Enabled" : "Disabled"}
                </Button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <p className="font-medium">Verify Blocks</p>
                  <p className="text-sm text-muted-foreground">Validate block signatures</p>
                </div>
                <Button
                  variant={verifyBlocks ? "default" : "outline"}
                  size="sm"
                  onClick={() => setVerifyBlocks(!verifyBlocks)}
                >
                  {verifyBlocks ? "Enabled" : "Disabled"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Benefits Info */}
          <Alert>
            <TrendingUp className="h-4 w-4" />
            <AlertTitle>Why Use Checkpoint Sync?</AlertTitle>
            <AlertDescription className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="flex items-start gap-2">
                  <Zap className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="font-semibold">Faster Sync</p>
                    <p className="text-xs text-muted-foreground">
                      Skip downloading old blocks
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <HardDrive className="h-4 w-4 text-blue-500 mt-0.5" />
                  <div>
                    <p className="font-semibold">Less Storage</p>
                    <p className="text-xs text-muted-foreground">
                      Reduce disk space requirements
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Server className="h-4 w-4 text-purple-500 mt-0.5" />
                  <div>
                    <p className="font-semibold">Lower Bandwidth</p>
                    <p className="text-xs text-muted-foreground">
                      Download only recent blocks
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="font-semibold">Verified Safe</p>
                    <p className="text-xs text-muted-foreground">
                      Cryptographically secure
                    </p>
                  </div>
                </div>
              </div>
            </AlertDescription>
          </Alert>

          {/* Technical Info */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>How It Works</AlertTitle>
            <AlertDescription className="text-sm space-y-2">
              <p>
                Checkpoint sync allows your node to start from a trusted blockchain state 
                instead of validating every block from genesis. This dramatically reduces 
                initial sync time.
              </p>
              <p className="font-semibold mt-2">Security:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Checkpoints are cryptographically signed by multiple trusted nodes</li>
                <li>Block headers are still validated back to the checkpoint</li>
                <li>UTXOs are verified against the checkpoint state</li>
                <li>Full validation continues from checkpoint forward</li>
              </ul>
              <p className="font-semibold mt-2">Typical Sync Times:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Full sync from genesis: ~24-48 hours</li>
                <li>Checkpoint sync (1 month): ~2-4 hours</li>
                <li>Checkpoint sync (3 months): ~6-8 hours</li>
              </ul>
            </AlertDescription>
          </Alert>

          {/* Stats Card */}
          <Card className="bg-muted/30">
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Database className="h-4 w-4" />
                Current Blockchain Status
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Latest Block</p>
                  <p className="font-semibold text-lg">{formatBlockHeight(5001234)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Sync Progress</p>
                  <p className="font-semibold text-lg">
                    {syncStatus.isSyncing 
                      ? `${syncStatus.percentage.toFixed(0)}%`
                      : selectedCheckpoint 
                        ? "100%" 
                        : "Not Started"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Network</p>
                  <p className="font-semibold">Dogecoin Mainnet</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Node Type</p>
                  <p className="font-semibold">SPV Light Node</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}
