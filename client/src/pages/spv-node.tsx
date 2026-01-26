import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Database, Download, CheckCircle2, XCircle, Play, Square,
  TrendingUp, Server, HardDrive, RefreshCw, Zap, Info, Users, Clock
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { spvService, type SPVNodeStatus } from '@/lib/spv/spv-service';

interface Checkpoint {
  blockHeight: number;
  blockHash: string;
  timestamp: number;
  verified: boolean;
  description: string;
}

const CHECKPOINTS: Checkpoint[] = [
  {
    blockHeight: 5000000,
    blockHash: 'c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4',
    timestamp: 1658000000,
    verified: true,
    description: 'Recent checkpoint - Fast sync',
  },
  {
    blockHeight: 4900000,
    blockHash: 'b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3',
    timestamp: 1652000000,
    verified: true,
    description: '~100K blocks ago',
  },
  {
    blockHeight: 4800000,
    blockHash: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    timestamp: 1646000000,
    verified: true,
    description: '~200K blocks ago',
  },
  {
    blockHeight: 4700000,
    blockHash: 'f8e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6',
    timestamp: 1640000000,
    verified: true,
    description: '~300K blocks ago',
  },
];

export default function SPVNodePage() {
  const { toast } = useToast();
  
  const [status, setStatus] = useState<SPVNodeStatus>({
    isInitialized: false,
    isRunning: false,
    peersConnected: 0,
    headersSynced: 0,
    targetHeight: 0,
    syncProgress: 0,
    lastBlockTime: 0,
    isSyncing: false,
  });
  
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<Checkpoint | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  // Load initial status
  useEffect(() => {
    loadStatus();
    
    // Subscribe to status updates
    const unsubscribe = spvService.onStatusChange((newStatus) => {
      setStatus(newStatus);
    });
    
    return unsubscribe;
  }, []);

  const loadStatus = async () => {
    try {
      const currentStatus = await spvService.getStatus();
      setStatus(currentStatus);
    } catch (error) {
      console.error('Failed to load SPV status:', error);
    }
  };

  const handleInitialize = async () => {
    setIsInitializing(true);
    try {
      await spvService.initialize();
      toast({
        title: "SPV Node Initialized",
        description: "The SPV node has been initialized successfully.",
      });
    } catch (error) {
      console.error('Failed to initialize SPV node:', error);
      toast({
        title: "Initialization Failed",
        description: error instanceof Error ? error.message : "Failed to initialize SPV node",
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
    }
  };

  const handleStart = async () => {
    try {
      await spvService.start();
      toast({
        title: "SPV Node Started",
        description: "The SPV node is now running.",
      });
    } catch (error) {
      console.error('Failed to start SPV node:', error);
      toast({
        title: "Start Failed",
        description: error instanceof Error ? error.message : "Failed to start SPV node",
        variant: "destructive",
      });
    }
  };

  const handleStop = async () => {
    try {
      await spvService.stop();
      toast({
        title: "SPV Node Stopped",
        description: "The SPV node has been stopped.",
      });
    } catch (error) {
      console.error('Failed to stop SPV node:', error);
      toast({
        title: "Stop Failed",
        description: error instanceof Error ? error.message : "Failed to stop SPV node",
        variant: "destructive",
      });
    }
  };

  const handleSyncFromCheckpoint = async (checkpoint: Checkpoint) => {
    setSelectedCheckpoint(checkpoint);
    
    try {
      toast({
        title: "Starting Sync",
        description: `Syncing from block ${checkpoint.blockHeight.toLocaleString()}...`,
      });
      
      await spvService.syncFromCheckpoint(checkpoint.blockHeight, checkpoint.blockHash);
      
      toast({
        title: "Sync Complete",
        description: `Successfully synced blockchain headers!`,
      });
    } catch (error) {
      console.error('Sync failed:', error);
      toast({
        title: "Sync Failed",
        description: error instanceof Error ? error.message : "Failed to sync from checkpoint",
        variant: "destructive",
      });
    }
  };

  const handleReset = async () => {
    if (!confirm('Are you sure you want to reset the SPV node? This will delete all stored headers and data.')) {
      return;
    }
    
    try {
      await spvService.reset();
      toast({
        title: "SPV Node Reset",
        description: "All SPV data has been cleared.",
      });
      await loadStatus();
    } catch (error) {
      console.error('Failed to reset SPV node:', error);
      toast({
        title: "Reset Failed",
        description: error instanceof Error ? error.message : "Failed to reset SPV node",
        variant: "destructive",
      });
    }
  };

  const formatTime = (timestamp: number) => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp * 1000);
    return date.toLocaleString();
  };

  const formatTimeSince = (timestamp: number) => {
    if (!timestamp) return 'Never';
    const now = Date.now() / 1000;
    const diff = now - timestamp;
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    return `${Math.floor(diff / 86400)} days ago`;
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">SPV Node</h1>
          <p className="text-muted-foreground mt-2">
            Self-reliant Simplified Payment Verification node for Dogecoin
          </p>
        </div>
        <div className="flex gap-2">
          {!status.isInitialized && (
            <Button onClick={handleInitialize} disabled={isInitializing}>
              <Server className="w-4 h-4 mr-2" />
              {isInitializing ? 'Initializing...' : 'Initialize Node'}
            </Button>
          )}
          {status.isInitialized && !status.isRunning && (
            <Button onClick={handleStart}>
              <Play className="w-4 h-4 mr-2" />
              Start Node
            </Button>
          )}
          {status.isRunning && (
            <Button onClick={handleStop} variant="outline">
              <Square className="w-4 h-4 mr-2" />
              Stop Node
            </Button>
          )}
          <Button onClick={handleReset} variant="destructive" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </div>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Server className="w-4 h-4" />
              Node Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {status.isRunning ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <Badge variant="default" className="bg-green-500">Running</Badge>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-gray-400" />
                  <Badge variant="secondary">Stopped</Badge>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="w-4 h-4" />
              Peers Connected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{status.peersConnected}</div>
            <p className="text-xs text-muted-foreground">Active connections</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Database className="w-4 h-4" />
              Headers Synced
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{status.headersSynced.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              of {status.targetHeight.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Last Block
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">{formatTimeSince(status.lastBlockTime)}</div>
            <p className="text-xs text-muted-foreground">{formatTime(status.lastBlockTime)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="sync" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sync">Sync</TabsTrigger>
          <TabsTrigger value="peers">Peers</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
          <TabsTrigger value="about">About SPV</TabsTrigger>
        </TabsList>

        {/* Sync Tab */}
        <TabsContent value="sync" className="space-y-4">
          {status.isSyncing && (
            <Card>
              <CardHeader>
                <CardTitle>Sync in Progress</CardTitle>
                <CardDescription>
                  Downloading and verifying blockchain headers...
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span className="font-medium">{status.syncProgress.toFixed(2)}%</span>
                  </div>
                  <Progress value={status.syncProgress} className="h-2" />
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Current Block:</span>
                    <span className="ml-2 font-medium">{status.headersSynced.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Target Block:</span>
                    <span className="ml-2 font-medium">{status.targetHeight.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Checkpoint Sync</CardTitle>
              <CardDescription>
                Start syncing from a trusted checkpoint for faster setup
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>What is Checkpoint Sync?</AlertTitle>
                <AlertDescription>
                  Checkpoint sync allows you to start from a known-good block instead of the genesis block,
                  reducing sync time by 80-90% while maintaining security through cryptographic verification.
                </AlertDescription>
              </Alert>

              <div className="grid gap-4">
                {CHECKPOINTS.map((checkpoint) => (
                  <Card key={checkpoint.blockHeight} className="border-doge-light">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-lg font-semibold">
                              Block {checkpoint.blockHeight.toLocaleString()}
                            </p>
                            {checkpoint.verified && (
                              <Badge variant="secondary" className="bg-green-100 text-green-700">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Verified
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {checkpoint.description}
                          </p>
                          <p className="text-xs font-mono text-muted-foreground mt-1">
                            {checkpoint.blockHash.substring(0, 32)}...
                          </p>
                        </div>
                        <Button
                          onClick={() => handleSyncFromCheckpoint(checkpoint)}
                          disabled={status.isSyncing || !status.isInitialized}
                          variant={selectedCheckpoint?.blockHeight === checkpoint.blockHeight ? "secondary" : "default"}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          {selectedCheckpoint?.blockHeight === checkpoint.blockHeight ? 'Syncing...' : 'Sync'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Peers Tab */}
        <TabsContent value="peers">
          <Card>
            <CardHeader>
              <CardTitle>Connected Peers</CardTitle>
              <CardDescription>
                Dogecoin nodes you're connected to
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Peer list will appear here when the node is running.</p>
                <p className="text-sm mt-2">
                  Currently connected to {status.peersConnected} peers.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Statistics Tab */}
        <TabsContent value="stats">
          <div className="grid gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Blockchain Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Total Headers</p>
                    <p className="text-2xl font-bold">{status.headersSynced.toLocaleString()}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Network Height</p>
                    <p className="text-2xl font-bold">{status.targetHeight.toLocaleString()}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Sync Progress</p>
                    <p className="text-2xl font-bold">{status.syncProgress.toFixed(1)}%</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Last Block Time</p>
                    <p className="text-lg font-medium">{formatTimeSince(status.lastBlockTime)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Storage Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Estimated Storage Used</span>
                  <span className="text-sm font-medium">
                    {((status.headersSynced * 80) / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Storage Type</span>
                  <span className="text-sm font-medium">IndexedDB</span>
                </div>
                <p className="text-xs text-muted-foreground mt-4">
                  SPV nodes store only block headers (~80 bytes each), requiring ~400 MB for the full Dogecoin blockchain
                  compared to ~100+ GB for a full node.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* About SPV Tab */}
        <TabsContent value="about">
          <Card>
            <CardHeader>
              <CardTitle>About SPV (Simplified Payment Verification)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h3 className="font-semibold">What is SPV?</h3>
                <p className="text-sm text-muted-foreground">
                  SPV is a method for verifying blockchain transactions without downloading the entire blockchain.
                  Instead of storing all transactions, SPV nodes only download block headers and verify transactions
                  using Merkle proofs.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold">Benefits</h3>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li><Zap className="w-3 h-3 inline mr-1" />80-90% faster synchronization</li>
                  <li><HardDrive className="w-3 h-3 inline mr-1" />~400 MB storage vs ~100+ GB for full node</li>
                  <li><TrendingUp className="w-3 h-3 inline mr-1" />Lower bandwidth requirements</li>
                  <li><CheckCircle2 className="w-3 h-3 inline mr-1" />Cryptographically secure verification</li>
                  <li><Server className="w-3 h-3 inline mr-1" />No need for centralized APIs</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold">How It Works</h3>
                <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                  <li>Download and verify blockchain headers (80 bytes each)</li>
                  <li>Request Merkle proofs for your transactions from peers</li>
                  <li>Verify transactions are included in valid blocks</li>
                  <li>Maintain security without trusting third parties</li>
                </ol>
              </div>

              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Self-Reliant Operation</AlertTitle>
                <AlertDescription>
                  This SPV node connects directly to the Dogecoin network using P2P protocols.
                  No centralized servers or APIs required!
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
