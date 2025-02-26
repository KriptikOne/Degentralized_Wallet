import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  HelpCircle, 
  Settings as SettingsIcon, 
  Server, 
  Save, 
  Upload, 
  Download, 
  FileUp, 
  FileDown, 
  ShieldAlert, 
  Database
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NodeSettings } from "@/lib/ai-service";

interface APIKeys {
  openai?: string;
  grok?: string;
  replit?: string;
}

interface Settings {
  preferredAIProvider: string;
  aiMode: "local" | "enhanced";
  apiKeys: APIKeys;
  nodeSettings: NodeSettings;
}

const DEFAULT_SETTINGS: Settings = {
  preferredAIProvider: "openai",
  aiMode: "local",
  apiKeys: {},
  nodeSettings: {
    rpcUrl: "http://127.0.0.1:22555",
    rpcUsername: "your_rpc_username",
    rpcPassword: "your_rpc_password",
    walletPath: "/path/to/wallet.dat",
    network: "mainnet",
    feeRate: "10000",
    outputValue: "1000"
  }
};

export default function Settings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [nodeDialogOpen, setNodeDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem("doge_settings");
    if (savedSettings) {
      try {
        const parsedSettings = JSON.parse(savedSettings);
        // Make sure to maintain backward compatibility
        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsedSettings,
          nodeSettings: {
            ...DEFAULT_SETTINGS.nodeSettings,
            ...(parsedSettings.nodeSettings || {})
          }
        });
      } catch (e) {
        console.error("Error parsing settings:", e);
        setSettings(DEFAULT_SETTINGS);
      }
    }
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem("doge_settings", JSON.stringify(settings));
    // Simulate a storage event to update other components
    window.dispatchEvent(new StorageEvent("storage", {
      key: "doge_settings",
      newValue: JSON.stringify(settings)
    }));
    
    // Show success toast
    toast({
      title: "Settings saved",
      description: "Your settings have been updated.",
      variant: "default"
    });
  };

  return (
    <div className="container py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">Settings</h1>
      
      <Tabs defaultValue="ai" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="ai">AI Assistant</TabsTrigger>
          <TabsTrigger value="node">Node Configuration</TabsTrigger>
          <TabsTrigger value="backup">Backup & Restore</TabsTrigger>
        </TabsList>
        
        <TabsContent value="ai" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>DogeSeekAI Settings</CardTitle>
              <CardDescription>
                Configure how the AI assistant operates in your wallet
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  AI Mode
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle size={16} className="text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">Choose between local processing (no API keys required) or enhanced mode with external API access.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </Label>
                <Select 
                  value={settings.aiMode}
                  onValueChange={(value: "local" | "enhanced") => setSettings({...settings, aiMode: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select AI Mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="local">Local Mode (No API required)</SelectItem>
                    <SelectItem value="enhanced">Enhanced Mode (API key required)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {settings.aiMode === "enhanced" && (
                <>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Preferred AI Provider
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle size={16} className="text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">Select which AI service to use for enhanced capabilities.</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </Label>
                    <Select 
                      value={settings.preferredAIProvider}
                      onValueChange={(value) => setSettings({...settings, preferredAIProvider: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select AI Provider" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="grok">Grok AI</SelectItem>
                        <SelectItem value="replit">Replit AI</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {settings.preferredAIProvider === "openai" && (
                    <div className="space-y-2">
                      <Label>OpenAI API Key</Label>
                      <Input 
                        type="password"
                        value={settings.apiKeys.openai || ""} 
                        onChange={(e) => setSettings({
                          ...settings, 
                          apiKeys: {...settings.apiKeys, openai: e.target.value}
                        })}
                        placeholder="sk-..." 
                      />
                    </div>
                  )}
                  
                  {settings.preferredAIProvider === "grok" && (
                    <div className="space-y-2">
                      <Label>Grok API Key</Label>
                      <Input 
                        type="password"
                        value={settings.apiKeys.grok || ""} 
                        onChange={(e) => setSettings({
                          ...settings, 
                          apiKeys: {...settings.apiKeys, grok: e.target.value}
                        })}
                        placeholder="grok-..." 
                      />
                    </div>
                  )}
                  
                  {settings.preferredAIProvider === "replit" && (
                    <div className="space-y-2">
                      <Label>Replit API Key</Label>
                      <Input 
                        type="password"
                        value={settings.apiKeys.replit || ""} 
                        onChange={(e) => setSettings({
                          ...settings, 
                          apiKeys: {...settings.apiKeys, replit: e.target.value}
                        })}
                        placeholder="replit-..." 
                      />
                    </div>
                  )}
                </>
              )}
              
              <Button onClick={handleSaveSettings}>Save AI Settings</Button>
            </CardContent>
          </Card>
          
          <div className="text-sm text-muted-foreground mt-4">
            <p className="mb-2"><strong>Note:</strong> API keys are stored in your browser's local storage and are never sent to our servers.</p>
            <p>In local mode, DogeSeekAI provides basic information about Dogecoin and wallet features. Enhanced mode adds web search and more advanced capabilities.</p>
          </div>
        </TabsContent>
        
        <TabsContent value="node" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Node Configuration</CardTitle>
                  <CardDescription>
                    Configure your Dogecoin node settings and wallet
                  </CardDescription>
                </div>
                <Dialog open={nodeDialogOpen} onOpenChange={setNodeDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="flex items-center gap-1">
                      <Server size={16} />
                      Configure Node
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Node Configuration</DialogTitle>
                      <DialogDescription>
                        Dogecoin.conf Settings
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-6 py-4">
                      <div className="space-y-2">
                        <Label>RPC URL</Label>
                        <Input 
                          value={settings.nodeSettings.rpcUrl} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            nodeSettings: {...settings.nodeSettings, rpcUrl: e.target.value}
                          })}
                        />
                        <p className="text-xs text-muted-foreground">The URL where your Dogecoin node is running</p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>RPC Username</Label>
                        <Input 
                          value={settings.nodeSettings.rpcUsername} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            nodeSettings: {...settings.nodeSettings, rpcUsername: e.target.value}
                          })}
                        />
                        <p className="text-xs text-muted-foreground">Username from your dogecoin.conf file</p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>RPC Password</Label>
                        <Input 
                          type="password"
                          value={settings.nodeSettings.rpcPassword} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            nodeSettings: {...settings.nodeSettings, rpcPassword: e.target.value}
                          })}
                        />
                        <p className="text-xs text-muted-foreground">Password from your dogecoin.conf file</p>
                      </div>
                      
                      <div className="pt-4 border-t">
                        <h3 className="text-lg font-medium mb-2">Wallet Settings</h3>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Wallet Path</Label>
                        <Input 
                          value={settings.nodeSettings.walletPath} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            nodeSettings: {...settings.nodeSettings, walletPath: e.target.value}
                          })}
                        />
                        <p className="text-xs text-muted-foreground">Full path to your wallet.dat file</p>
                      </div>
                      
                      <div className="pt-4 border-t">
                        <h3 className="text-lg font-medium mb-2">Advanced Settings</h3>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Network</Label>
                        <Select 
                          value={settings.nodeSettings.network}
                          onValueChange={(value) => setSettings({
                            ...settings, 
                            nodeSettings: {...settings.nodeSettings, network: value}
                          })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Network" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="mainnet">Mainnet</SelectItem>
                            <SelectItem value="testnet">Testnet</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">Choose between mainnet or testnet</p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Fee Rate (sats/vB)</Label>
                        <Input 
                          value={settings.nodeSettings.feeRate} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            nodeSettings: {...settings.nodeSettings, feeRate: e.target.value}
                          })}
                        />
                        <p className="text-xs text-muted-foreground">Transaction fee rate in satoshis per vByte</p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Output Value (sats)</Label>
                        <Input 
                          value={settings.nodeSettings.outputValue} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            nodeSettings: {...settings.nodeSettings, outputValue: e.target.value}
                          })}
                        />
                        <p className="text-xs text-muted-foreground">Value for inscription outputs in satoshis</p>
                      </div>
                      
                      <Button 
                        className="w-full mt-4" 
                        onClick={() => {
                          handleSaveSettings();
                          setNodeDialogOpen(false);
                        }}
                      >
                        Save Configuration
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border bg-muted/50 p-6 flex flex-col items-center justify-center gap-4">
                <Server className="h-12 w-12 text-amber-500" />
                <div className="text-center">
                  <h3 className="text-lg font-medium mb-2">Configure your Dogecoin node settings and wallet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Connect your wallet to a Dogecoin node for direct blockchain interaction, 
                    enabling features like inscriptions and transaction signing.
                  </p>
                  <Button 
                    variant="default" 
                    onClick={() => setNodeDialogOpen(true)}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  >
                    Configure Node
                  </Button>
                </div>
              </div>
              
              <div className="mt-6 space-y-4">
                <h3 className="text-lg font-medium">Current Configuration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border rounded-md p-4">
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">RPC URL</h4>
                    <p className="text-sm truncate">{settings.nodeSettings.rpcUrl}</p>
                  </div>
                  <div className="border rounded-md p-4">
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Network</h4>
                    <p className="text-sm capitalize">{settings.nodeSettings.network}</p>
                  </div>
                  <div className="border rounded-md p-4">
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Fee Rate</h4>
                    <p className="text-sm">{settings.nodeSettings.feeRate} sats/vB</p>
                  </div>
                  <div className="border rounded-md p-4">
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Output Value</h4>
                    <p className="text-sm">{settings.nodeSettings.outputValue} satoshis</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="backup" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Backup & Restore</CardTitle>
              <CardDescription>
                Securely backup and restore your wallet data, credentials, and settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Backup Section */}
              <div className="border rounded-lg p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <FileDown className="h-6 w-6 text-amber-500" />
                  <h3 className="text-lg font-medium">Backup Your Data</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Export your wallet credentials, settings, and stored data to a secure file that you can store externally.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                  <Card className="bg-muted/30">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="h-5 w-5 text-amber-500" />
                        <h4 className="font-medium">Wallet Credentials</h4>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Export your encrypted private keys and seed phrases
                      </p>
                      <Button 
                        variant="outline" 
                        className="w-full flex items-center gap-2"
                        onClick={() => {
                          const wallets = JSON.parse(localStorage.getItem('wallets') || '[]');
                          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(wallets));
                          const downloadAnchorNode = document.createElement('a');
                          downloadAnchorNode.setAttribute("href", dataStr);
                          downloadAnchorNode.setAttribute("download", "doge-wallet-credentials.json");
                          document.body.appendChild(downloadAnchorNode);
                          downloadAnchorNode.click();
                          downloadAnchorNode.remove();
                          
                          toast({
                            title: "Credentials Exported",
                            description: "Your wallet credentials have been exported successfully.",
                          });
                        }}
                      >
                        <Download size={16} />
                        Export Credentials
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-muted/30">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <SettingsIcon className="h-5 w-5 text-amber-500" />
                        <h4 className="font-medium">App Settings</h4>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Export all your application preferences and configurations
                      </p>
                      <Button 
                        variant="outline" 
                        className="w-full flex items-center gap-2"
                        onClick={() => {
                          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(
                            JSON.stringify({
                              settings: JSON.parse(localStorage.getItem('doge_settings') || '{}'),
                              currentWallet: localStorage.getItem('currentWalletId')
                            })
                          );
                          const downloadAnchorNode = document.createElement('a');
                          downloadAnchorNode.setAttribute("href", dataStr);
                          downloadAnchorNode.setAttribute("download", "doge-app-settings.json");
                          document.body.appendChild(downloadAnchorNode);
                          downloadAnchorNode.click();
                          downloadAnchorNode.remove();
                          
                          toast({
                            title: "Settings Exported",
                            description: "Your application settings have been exported successfully.",
                          });
                        }}
                      >
                        <Download size={16} />
                        Export Settings
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-muted/30 md:col-span-2">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Database className="h-5 w-5 text-amber-500" />
                        <h4 className="font-medium">Complete Backup</h4>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Export all data, including credentials, settings, transaction history, and contacts
                      </p>
                      <Button 
                        variant="default" 
                        className="w-full flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                        onClick={() => {
                          // Collect all localStorage data
                          const backupData = {
                            wallets: JSON.parse(localStorage.getItem('wallets') || '[]'),
                            currentWalletId: localStorage.getItem('currentWalletId'),
                            settings: JSON.parse(localStorage.getItem('doge_settings') || '{}'),
                            contacts: JSON.parse(localStorage.getItem('contacts') || '[]'),
                            transactions: JSON.parse(localStorage.getItem('transactions') || '[]'),
                            version: '1.0',
                            timestamp: new Date().toISOString()
                          };
                          
                          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData));
                          const downloadAnchorNode = document.createElement('a');
                          downloadAnchorNode.setAttribute("href", dataStr);
                          downloadAnchorNode.setAttribute("download", `doge-wallet-backup-${new Date().toISOString().slice(0,10)}.json`);
                          document.body.appendChild(downloadAnchorNode);
                          downloadAnchorNode.click();
                          downloadAnchorNode.remove();
                          
                          toast({
                            title: "Complete Backup Created",
                            description: "Your complete wallet backup has been exported successfully.",
                          });
                        }}
                      >
                        <Download size={16} />
                        Create Complete Backup
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
              
              {/* Restore Section */}
              <div className="border rounded-lg p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <FileUp className="h-6 w-6 text-amber-500" />
                  <h3 className="text-lg font-medium">Restore From Backup</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Restore your wallet from a previously created backup file
                </p>
                
                <div className="pt-4 space-y-4">
                  <div className="border-dashed border-2 rounded-lg p-8 text-center space-y-4">
                    <input
                      type="file"
                      id="restore-file"
                      className="hidden"
                      ref={fileInputRef}
                      accept=".json"
                      onChange={(e) => {
                        const fileReader = new FileReader();
                        const file = e.target.files?.[0];
                        
                        if (!file) return;
                        
                        fileReader.readAsText(file, "UTF-8");
                        fileReader.onload = e => {
                          try {
                            const content = e.target?.result as string;
                            const data = JSON.parse(content);
                            
                            // Determine what type of backup it is
                            if (data.version && data.timestamp) {
                              // It's a complete backup
                              if (data.wallets) localStorage.setItem('wallets', JSON.stringify(data.wallets));
                              if (data.currentWalletId) localStorage.setItem('currentWalletId', data.currentWalletId);
                              if (data.settings) localStorage.setItem('doge_settings', JSON.stringify(data.settings));
                              if (data.contacts) localStorage.setItem('contacts', JSON.stringify(data.contacts));
                              if (data.transactions) localStorage.setItem('transactions', JSON.stringify(data.transactions));
                              
                              toast({
                                title: "Backup Restored",
                                description: "Your complete wallet backup has been restored successfully.",
                              });
                              
                              // Update settings state
                              if (data.settings) {
                                setSettings({
                                  ...DEFAULT_SETTINGS,
                                  ...data.settings,
                                  nodeSettings: {
                                    ...DEFAULT_SETTINGS.nodeSettings,
                                    ...(data.settings.nodeSettings || {})
                                  }
                                });
                              }
                              
                              // Force refresh components by dispatching storage event
                              window.dispatchEvent(new StorageEvent("storage", {
                                key: "doge_settings",
                                newValue: localStorage.getItem('doge_settings')
                              }));
                            } else if (Array.isArray(data)) {
                              // It's a wallets credentials backup
                              localStorage.setItem('wallets', JSON.stringify(data));
                              
                              toast({
                                title: "Credentials Restored",
                                description: "Your wallet credentials have been restored successfully.",
                              });
                            } else if (data.settings) {
                              // It's a settings backup
                              localStorage.setItem('doge_settings', JSON.stringify(data.settings));
                              if (data.currentWallet) localStorage.setItem('currentWalletId', data.currentWallet);
                              
                              // Update settings state
                              setSettings({
                                ...DEFAULT_SETTINGS,
                                ...data.settings,
                                nodeSettings: {
                                  ...DEFAULT_SETTINGS.nodeSettings,
                                  ...(data.settings.nodeSettings || {})
                                }
                              });
                              
                              // Force refresh components
                              window.dispatchEvent(new StorageEvent("storage", {
                                key: "doge_settings",
                                newValue: JSON.stringify(data.settings)
                              }));
                              
                              toast({
                                title: "Settings Restored",
                                description: "Your application settings have been restored successfully.",
                              });
                            } else {
                              throw new Error("Unknown backup format");
                            }
                          } catch (error) {
                            console.error("Error restoring backup:", error);
                            toast({
                              title: "Restore Failed",
                              description: "The backup file is invalid or corrupted.",
                              variant: "destructive"
                            });
                          }
                        };
                        fileReader.onerror = () => {
                          toast({
                            title: "Restore Failed",
                            description: "An error occurred while reading the file.",
                            variant: "destructive"
                          });
                        };
                      }}
                    />
                    <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                    <div>
                      <p className="text-sm mb-2">Drag and drop your backup file here, or click to browse</p>
                      <Button
                        variant="outline"
                        onClick={() => document.getElementById('restore-file')?.click()}
                      >
                        Select Backup File
                      </Button>
                    </div>
                  </div>
                  
                  <div className="bg-amber-100/20 border border-amber-200 p-4 rounded-md">
                    <p className="text-sm text-amber-800 flex items-start gap-2">
                      <ShieldAlert className="h-5 w-5 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>Security Warning:</strong> Only restore backups from trusted sources. 
                        Importing malicious backup files could compromise your wallet security.
                      </span>
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="text-sm text-muted-foreground mt-4">
                <p><strong>Note:</strong> Backup files contain sensitive information. Store them securely and never share them with others.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
