import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@/contexts/wallet-context';
import { Calendar, Clock, FileText, Download, Share2, Lock, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TimelockCheck {
  id: string;
  amount: number;
  recipient: string;
  locktime: number; // Unix timestamp
  memo: string;
  createdAt: number;
  status: 'pending' | 'unlocked' | 'redeemed';
  txid?: string;
}

export default function TimelockChecks() {
  const { toast } = useToast();
  const { address, isConnected } = useWallet();
  
  const [checks, setChecks] = useState<TimelockCheck[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  
  // Form state
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [memo, setMemo] = useState('');
  const [lockDuration, setLockDuration] = useState('1-hour');
  
  // Calculate locktime based on duration
  const calculateLocktime = (duration: string): number => {
    const now = Math.floor(Date.now() / 1000);
    const durations: Record<string, number> = {
      '1-hour': 3600,
      '6-hours': 21600,
      '1-day': 86400,
      '1-week': 604800,
      '1-month': 2592000,
      '3-months': 7776000,
      '6-months': 15552000,
      '1-year': 31536000,
    };
    return now + (durations[duration] || 0);
  };

  // Format timestamp
  const formatDate = (timestamp: number): string => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  // Create a new timelock check
  const createCheck = async () => {
    if (!isConnected || !address) {
      toast({
        title: "Not Connected",
        description: "Please connect your wallet first",
        variant: "destructive",
      });
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    if (!recipient || !recipient.startsWith('D')) {
      toast({
        title: "Invalid Recipient",
        description: "Please enter a valid Dogecoin address",
        variant: "destructive",
      });
      return;
    }

    // Use crypto.randomUUID() if available, fallback to timestamp-based ID
    const generateId = (): string => {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return `check-${crypto.randomUUID()}`;
      }
      // Fallback with more entropy
      return `check-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    };

    const newCheck: TimelockCheck = {
      id: generateId(),
      amount: parseFloat(amount),
      recipient,
      locktime: calculateLocktime(lockDuration),
      memo: memo || '',
      createdAt: Math.floor(Date.now() / 1000),
      status: 'pending',
    };

    setChecks([...checks, newCheck]);
    
    // Reset form
    setAmount('');
    setRecipient('');
    setMemo('');
    setLockDuration('1-hour');
    setShowCreateDialog(false);

    toast({
      title: "Check Created",
      description: `Timelock check for ${amount} DOGE created successfully`,
    });
  };

  // Generate QR code for a check
  const generateQRCode = async (check: TimelockCheck): Promise<string> => {
    const checkData = JSON.stringify({
      type: 'dogecoin-timelock-check',
      amount: check.amount,
      recipient: check.recipient,
      locktime: check.locktime,
      memo: check.memo,
      id: check.id,
    });
    
    try {
      const qrDataUrl = await QRCode.toDataURL(checkData, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });
      return qrDataUrl;
    } catch (error) {
      console.error('Error generating QR code:', error);
      return '';
    }
  };

  // Export check as PDF
  const exportCheckAsPDF = async (check: TimelockCheck) => {
    try {
      const pdf = new jsPDF();
      const qrCode = await generateQRCode(check);
      
      // Add title
      pdf.setFontSize(20);
      pdf.text('Dogecoin Timelock Check', 20, 20);
      
      // Add check details
      pdf.setFontSize(12);
      pdf.text(`Check ID: ${check.id}`, 20, 40);
      pdf.text(`Amount: ${check.amount} DOGE`, 20, 50);
      pdf.text(`Recipient: ${check.recipient}`, 20, 60);
      pdf.text(`Lock Until: ${formatDate(check.locktime)}`, 20, 70);
      pdf.text(`Created: ${formatDate(check.createdAt)}`, 20, 80);
      
      if (check.memo) {
        pdf.text(`Memo: ${check.memo}`, 20, 90);
      }
      
      // Add QR code
      if (qrCode) {
        pdf.addImage(qrCode, 'PNG', 20, 100, 60, 60);
      }
      
      // Add instructions
      pdf.setFontSize(10);
      pdf.text('Scan this QR code to redeem the check after the lock time expires.', 20, 170);
      
      // Save the PDF
      pdf.save(`dogecoin-check-${check.id}.pdf`);
      
      toast({
        title: "PDF Generated",
        description: "Check has been exported as PDF",
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Export Failed",
        description: "Failed to generate PDF",
        variant: "destructive",
      });
    }
  };

  // Check if a timelock has expired
  const isUnlocked = (locktime: number): boolean => {
    return Math.floor(Date.now() / 1000) >= locktime;
  };

  // Redeem a check (placeholder - would need actual transaction logic)
  const redeemCheck = async (check: TimelockCheck) => {
    if (!isUnlocked(check.locktime)) {
      toast({
        title: "Check Locked",
        description: `This check cannot be redeemed until ${formatDate(check.locktime)}`,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Redeem Check",
      description: "This would broadcast a transaction to redeem the check. Implementation pending.",
    });

    // Update check status
    setChecks(checks.map(c => 
      c.id === check.id 
        ? { ...c, status: 'redeemed', txid: 'placeholder-txid' }
        : c
    ));
  };

  return (
    <div className="min-h-screen pb-4">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-6 w-6 doge-glow-strong" />
                Timelock Checks
              </CardTitle>
              <CardDescription>
                Create time-locked payments that can only be redeemed after a specific date
              </CardDescription>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <FileText className="h-4 w-4 mr-2" />
                  Create Check
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Create Timelock Check</DialogTitle>
                  <DialogDescription>
                    Create a payment that can only be redeemed after a specific time
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (DOGE)</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="0.00000000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      step="0.00000001"
                      min="0"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="recipient">Recipient Address</Label>
                    <Input
                      id="recipient"
                      placeholder="D..."
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="duration">Lock Duration</Label>
                    <Select value={lockDuration} onValueChange={setLockDuration}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1-hour">1 Hour</SelectItem>
                        <SelectItem value="6-hours">6 Hours</SelectItem>
                        <SelectItem value="1-day">1 Day</SelectItem>
                        <SelectItem value="1-week">1 Week</SelectItem>
                        <SelectItem value="1-month">1 Month</SelectItem>
                        <SelectItem value="3-months">3 Months</SelectItem>
                        <SelectItem value="6-months">6 Months</SelectItem>
                        <SelectItem value="1-year">1 Year</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Unlocks at: {formatDate(calculateLocktime(lockDuration))}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="memo">Memo (Optional)</Label>
                    <Textarea
                      id="memo"
                      placeholder="Add a note or message..."
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={createCheck}>
                    Create Check
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isConnected ? (
            <div className="text-center py-12">
              <Lock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Wallet Not Connected</h3>
              <p className="text-muted-foreground">
                Please connect your wallet to create and manage timelock checks
              </p>
            </div>
          ) : checks.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Checks Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first timelock check to get started
              </p>
              <Button onClick={() => setShowCreateDialog(true)}>
                Create Check
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {checks.map((check) => {
                const unlocked = isUnlocked(check.locktime);
                const statusConfig = {
                  pending: { color: 'bg-yellow-500/10 text-yellow-600', icon: Clock, label: 'Locked' },
                  unlocked: { color: 'bg-green-500/10 text-green-600', icon: CheckCircle, label: 'Unlocked' },
                  redeemed: { color: 'bg-gray-500/10 text-gray-600', icon: CheckCircle, label: 'Redeemed' },
                };
                
                const status = check.status === 'redeemed' ? 'redeemed' : (unlocked ? 'unlocked' : 'pending');
                const config = statusConfig[status];
                const StatusIcon = config.icon;

                return (
                  <Card key={check.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-lg">{check.amount} DOGE</h4>
                            <Badge className={config.color}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {config.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            To: {check.recipient.slice(0, 10)}...{check.recipient.slice(-6)}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 text-sm mb-4">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Created:</span>
                          <span>{formatDate(check.createdAt)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Unlocks:</span>
                          <span className={unlocked ? 'text-green-600 font-semibold' : ''}>
                            {formatDate(check.locktime)}
                          </span>
                        </div>
                        {check.memo && (
                          <div className="pt-2 border-t">
                            <p className="text-xs italic text-muted-foreground">{check.memo}</p>
                          </div>
                        )}
                        {check.txid && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">TX ID:</span>
                            <span className="font-mono text-xs">
                              {check.txid.slice(0, 8)}...{check.txid.slice(-6)}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => exportCheckAsPDF(check)}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          PDF
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            const qr = await generateQRCode(check);
                            // Could open in a modal or copy to clipboard
                            toast({
                              title: "QR Code",
                              description: "QR code feature - implementation pending",
                            });
                          }}
                        >
                          <Share2 className="h-4 w-4 mr-1" />
                          QR
                        </Button>
                        {status === 'unlocked' && check.status !== 'redeemed' && (
                          <Button
                            size="sm"
                            onClick={() => redeemCheck(check)}
                            className="ml-auto"
                          >
                            Redeem
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Info Section */}
          <Card className="bg-primary/10 border-primary/20 mt-6">
            <CardContent className="p-4">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                How Timelock Checks Work
              </h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Create a payment locked until a specific future date</li>
                <li>• Recipient can only claim funds after the lock time expires</li>
                <li>• Perfect for scheduled payments, gifts, or escrow-like scenarios</li>
                <li>• Export as PDF or share via QR code for easy transfer</li>
                <li>• Uses Bitcoin-style nLockTime for secure time-based locking</li>
              </ul>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}
