import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Radio, Antenna, Signal, SignalHigh, SignalLow, SignalMedium, 
  SignalZero, Power, PowerOff, Send, Download, AlertCircle, 
  CheckCircle2, Info, Wifi, WifiOff
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';

interface LoRaConfig {
  frequency: number; // MHz
  spreadingFactor: number; // 7-12
  bandwidth: number; // kHz
  codingRate: string; // 4/5, 4/6, 4/7, 4/8
  txPower: number; // dBm
  syncWord: string;
}

interface LoRaStatus {
  connected: boolean;
  signalStrength: number; // RSSI in dBm
  lastPacketTime: number;
  sentPackets: number;
  receivedPackets: number;
  failedPackets: number;
}

interface RadioDogeMessage {
  id: string;
  type: 'tx' | 'block' | 'status';
  timestamp: number;
  data: string;
  status: 'pending' | 'sent' | 'confirmed' | 'failed';
  rssi?: number;
}

export default function RadioDogeIntegration() {
  const { toast } = useToast();
  
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [loraStatus, setLoraStatus] = useState<LoRaStatus>({
    connected: false,
    signalStrength: -120,
    lastPacketTime: 0,
    sentPackets: 0,
    receivedPackets: 0,
    failedPackets: 0,
  });
  
  const [config, setConfig] = useState<LoRaConfig>({
    frequency: 915.0, // Default US frequency
    spreadingFactor: 7,
    bandwidth: 125,
    codingRate: '4/5',
    txPower: 20,
    syncWord: '0x12',
  });
  
  const [messages, setMessages] = useState<RadioDogeMessage[]>([]);
  const [txData, setTxData] = useState('');
  const [txAddress, setTxAddress] = useState('');
  const [txAmount, setTxAmount] = useState('');

  // Simulate connection status updates
  useEffect(() => {
    if (isConnected) {
      const interval = setInterval(() => {
        setLoraStatus(prev => ({
          ...prev,
          signalStrength: -120 + Math.random() * 60, // Simulate signal fluctuation
          lastPacketTime: Date.now(),
        }));
      }, 5000);
      
      return () => clearInterval(interval);
    }
  }, [isConnected]);

  // Connect to LoRa device
  const connectToLoRa = async () => {
    setIsConnecting(true);
    
    try {
      // Simulate connection attempt
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // In production, this would connect to actual LoRa hardware via:
      // - Serial port API for USB-connected LoRa modules
      // - WebBluetooth for BLE-enabled LoRa devices
      // - WebUSB for direct USB communication
      // - Network API for networked LoRa gateways
      
      setIsConnected(true);
      setLoraStatus({
        connected: true,
        signalStrength: -80,
        lastPacketTime: Date.now(),
        sentPackets: 0,
        receivedPackets: 0,
        failedPackets: 0,
      });
      
      toast({
        title: "Connected",
        description: "Successfully connected to LoRa device",
      });
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: "Could not connect to LoRa device",
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect from LoRa device
  const disconnectFromLoRa = () => {
    setIsConnected(false);
    setLoraStatus({
      ...loraStatus,
      connected: false,
      signalStrength: -120,
    });
    
    toast({
      title: "Disconnected",
      description: "Disconnected from LoRa device",
    });
  };

  // Send transaction via RadioDoge
  const sendTransaction = async () => {
    if (!isConnected) {
      toast({
        title: "Not Connected",
        description: "Please connect to LoRa device first",
        variant: "destructive",
      });
      return;
    }

    if (!txAddress || !txAmount) {
      toast({
        title: "Invalid Input",
        description: "Please enter address and amount",
        variant: "destructive",
      });
      return;
    }

    // Generate unique ID with fallback for older browsers
    const generateId = (): string => {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
      }
      // Fallback ID generation
      return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    };

    const newMessage: RadioDogeMessage = {
      id: generateId(),
      type: 'tx',
      timestamp: Date.now(),
      data: JSON.stringify({
        to: txAddress,
        amount: txAmount,
        from: 'YOUR_ADDRESS', // Would be actual wallet address
      }),
      status: 'pending',
    };

    setMessages([newMessage, ...messages]);
    
    // Simulate sending
    setTimeout(() => {
      setMessages(msgs => msgs.map(m => 
        m.id === newMessage.id 
          ? { ...m, status: 'sent', rssi: loraStatus.signalStrength }
          : m
      ));
      
      setLoraStatus(prev => ({
        ...prev,
        sentPackets: prev.sentPackets + 1,
      }));
      
      toast({
        title: "Transaction Sent",
        description: "Transaction broadcast via RadioDoge network",
      });
    }, 2000);

    // Clear form
    setTxAddress('');
    setTxAmount('');
  };

  // Get signal icon based on strength
  const getSignalIcon = (rssi: number) => {
    if (rssi > -70) return <SignalHigh className="h-5 w-5 text-green-500" />;
    if (rssi > -85) return <SignalMedium className="h-5 w-5 text-yellow-500" />;
    if (rssi > -100) return <SignalLow className="h-5 w-5 text-orange-500" />;
    return <SignalZero className="h-5 w-5 text-red-500" />;
  };

  // Calculate signal quality percentage
  const getSignalQuality = (rssi: number): number => {
    // RSSI typically ranges from -120 (worst) to -40 (best)
    const normalized = Math.max(0, Math.min(100, ((rssi + 120) / 80) * 100));
    return Math.round(normalized);
  };

  return (
    <div className="min-h-screen pb-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Radio className="h-6 w-6 doge-glow-strong" />
            RadioDoge / LoRa Integration
          </CardTitle>
          <CardDescription>
            Send Dogecoin transactions over long-range radio networks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Connection Status */}
          <Card className={isConnected ? 'border-green-500/50' : 'border-gray-500/50'}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  {isConnected ? (
                    <Antenna className="h-8 w-8 text-green-500 animate-pulse" />
                  ) : (
                    <Antenna className="h-8 w-8 text-gray-400" />
                  )}
                  <div>
                    <h3 className="font-semibold">
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      LoRa Module Status
                    </p>
                  </div>
                </div>
                {isConnected ? (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={disconnectFromLoRa}
                  >
                    <PowerOff className="h-4 w-4 mr-2" />
                    Disconnect
                  </Button>
                ) : (
                  <Button 
                    onClick={connectToLoRa}
                    disabled={isConnecting}
                  >
                    {isConnecting ? (
                      <>
                        <Signal className="h-4 w-4 mr-2 animate-pulse" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Power className="h-4 w-4 mr-2" />
                        Connect
                      </>
                    )}
                  </Button>
                )}
              </div>

              {isConnected && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getSignalIcon(loraStatus.signalStrength)}
                      <span className="text-sm font-medium">Signal Strength</span>
                    </div>
                    <span className="text-sm font-semibold">
                      {loraStatus.signalStrength.toFixed(0)} dBm
                    </span>
                  </div>
                  <Progress value={getSignalQuality(loraStatus.signalStrength)} />
                  
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Sent</p>
                      <p className="text-lg font-semibold">{loraStatus.sentPackets}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Received</p>
                      <p className="text-lg font-semibold">{loraStatus.receivedPackets}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Failed</p>
                      <p className="text-lg font-semibold text-red-500">{loraStatus.failedPackets}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Tabs defaultValue="send" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="send">Send TX</TabsTrigger>
              <TabsTrigger value="config">Configuration</TabsTrigger>
              <TabsTrigger value="messages">Messages</TabsTrigger>
            </TabsList>

            {/* Send Transaction Tab */}
            <TabsContent value="send" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Send Transaction</CardTitle>
                  <CardDescription>
                    Broadcast a Dogecoin transaction via RadioDoge network
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="tx-address">Recipient Address</Label>
                    <Input
                      id="tx-address"
                      placeholder="D..."
                      value={txAddress}
                      onChange={(e) => setTxAddress(e.target.value)}
                      disabled={!isConnected}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tx-amount">Amount (DOGE)</Label>
                    <Input
                      id="tx-amount"
                      type="number"
                      placeholder="0.00000000"
                      value={txAmount}
                      onChange={(e) => setTxAmount(e.target.value)}
                      step="0.00000001"
                      disabled={!isConnected}
                    />
                  </div>

                  <Button 
                    onClick={sendTransaction} 
                    className="w-full"
                    disabled={!isConnected || !txAddress || !txAmount}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Send via RadioDoge
                  </Button>

                  {!isConnected && (
                    <Alert>
                      <WifiOff className="h-4 w-4" />
                      <AlertTitle>Not Connected</AlertTitle>
                      <AlertDescription>
                        Connect to a LoRa device to send transactions
                      </AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Configuration Tab */}
            <TabsContent value="config" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">LoRa Configuration</CardTitle>
                  <CardDescription>
                    Configure LoRa radio parameters
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="frequency">Frequency (MHz)</Label>
                    <Select
                      value={config.frequency.toString()}
                      onValueChange={(v) => setConfig({ ...config, frequency: parseFloat(v) })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="433.0">433 MHz (EU)</SelectItem>
                        <SelectItem value="868.0">868 MHz (EU)</SelectItem>
                        <SelectItem value="915.0">915 MHz (US)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sf">Spreading Factor</Label>
                    <Select
                      value={config.spreadingFactor.toString()}
                      onValueChange={(v) => setConfig({ ...config, spreadingFactor: parseInt(v) })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[7, 8, 9, 10, 11, 12].map(sf => (
                          <SelectItem key={sf} value={sf.toString()}>
                            SF{sf}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Higher = longer range, slower speed
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bandwidth">Bandwidth (kHz)</Label>
                    <Select
                      value={config.bandwidth.toString()}
                      onValueChange={(v) => setConfig({ ...config, bandwidth: parseInt(v) })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="125">125 kHz</SelectItem>
                        <SelectItem value="250">250 kHz</SelectItem>
                        <SelectItem value="500">500 kHz</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="txpower">TX Power (dBm)</Label>
                    <Input
                      id="txpower"
                      type="number"
                      value={config.txPower}
                      onChange={(e) => setConfig({ ...config, txPower: parseInt(e.target.value) })}
                      min="0"
                      max="20"
                    />
                    <p className="text-xs text-muted-foreground">
                      Range: 0-20 dBm (higher = more power, longer range)
                    </p>
                  </div>

                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertTitle>Configuration Note</AlertTitle>
                    <AlertDescription>
                      Changes take effect after reconnecting to the LoRa device. Ensure compliance with local radio regulations.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Messages Tab */}
            <TabsContent value="messages" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Message Log</CardTitle>
                  <CardDescription>
                    Recent RadioDoge transmissions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {messages.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Radio className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No messages yet</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className="p-3 rounded-lg border bg-muted/30"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <Badge variant={
                              msg.status === 'confirmed' ? 'default' :
                              msg.status === 'sent' ? 'secondary' :
                              msg.status === 'failed' ? 'destructive' :
                              'outline'
                            }>
                              {msg.status}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(msg.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm font-mono mb-1">
                            {msg.type.toUpperCase()}
                          </p>
                          <p className="text-xs text-muted-foreground break-all">
                            {msg.data.substring(0, 100)}
                            {msg.data.length > 100 && '...'}
                          </p>
                          {msg.rssi && (
                            <div className="flex items-center gap-2 mt-2 text-xs">
                              {getSignalIcon(msg.rssi)}
                              <span>RSSI: {msg.rssi.toFixed(0)} dBm</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Info Section */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>About RadioDoge</AlertTitle>
            <AlertDescription className="text-sm space-y-2">
              <p>
                RadioDoge enables sending Dogecoin transactions over long-range radio networks (LoRa),
                making it possible to transact without internet connectivity.
              </p>
              <p className="font-semibold mt-2">Hardware Requirements:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>LoRa radio module (e.g., RFM95, SX1276, SX1262)</li>
                <li>USB adapter or direct GPIO connection</li>
                <li>Appropriate antenna for your frequency band</li>
              </ul>
              <p className="font-semibold mt-2">Use Cases:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Off-grid transactions in remote areas</li>
                <li>Emergency communications during internet outages</li>
                <li>Mesh network-based cryptocurrency transfers</li>
                <li>Research and development in decentralized networks</li>
              </ul>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
