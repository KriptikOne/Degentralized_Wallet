import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChainSelector } from "@/components/ChainSelector";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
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
  Database,
  RefreshCw,
  DollarSign,
  Key,
  Bot,
  MousePointer,
  Trash2,
  ChevronsUpDown
} from "lucide-react";
import { ResetWalletButton } from "@/components/ResetWalletButton";
import { PasswordProtectionSettings } from "@/components/PasswordProtectionSettings";
import { cn } from "@/lib/utils";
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
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NodeSettings } from "@/lib/ai-service";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";

interface APIKeys {
  openai?: string;
  grok?: string;
  replit?: string;
  anthropic?: string;
  gemini?: string;
  claude?: string;
  perplexity?: string;
  mistral?: string;
  cryptoAgent?: string;
  custom?: string;
  customEndpoint?: string;
}

interface ExchangeRateAPIKeys {
  coingecko?: string;
  sochain?: string;
  blockchair?: string;
  binance?: string;
  gemini?: string;
}

// Cursor style options
export type CursorStyle = "default" | "doge-meme" | "doge-coin" | "doge-glasses" | "ghost-sheet" | "boo-ghost" | "middle-finger" | "doge-simple";

interface Settings {
  preferredAIProvider: string;
  aiMode: "local" | "enhanced";
  apiKeys: APIKeys;
  nodeSettings: NodeSettings;
  exchangeRateAPIKeys?: ExchangeRateAPIKeys;
  exchangeUpdateFrequency?: string;
  preferHtmlFallback?: boolean;
  manualRateOverride?: boolean;
  manualExchangeRate?: string;
  feeRateSettings?: {
    manualFeeRateOverride?: boolean;
    baseFeeRate?: string;
    preferSimulatedFeeRate?: boolean;
    feeUpdateFrequency?: string;
  };
  geminiSettings?: {
    model?: string;
    useExchange?: boolean;
    temperatureOverride?: number;
    maxTokensOverride?: number;
  };
  cryptoAgentSettings?: {
    model?: string;
    apiUrl?: string;
    version?: string;
    chainId?: number;
    useCryptoData?: boolean;
    useWalletAnalysis?: boolean;
    useMagicLink?: boolean;
    magicLinkKey?: string;
    enableTracing?: boolean;
  };
  // App customization settings
  customization?: {
    cursorStyle?: CursorStyle;
    enableCustomCursor?: boolean;
  };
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
  },
  exchangeRateAPIKeys: {},
  exchangeUpdateFrequency: "180000", // 3 minutes default
  manualRateOverride: false,
  manualExchangeRate: "0.12",
  feeRateSettings: {
    manualFeeRateOverride: false,
    baseFeeRate: "0.042",
    feeUpdateFrequency: "30" // 30 seconds default
  },
  geminiSettings: {
    model: "gemini-1.5-flash",
    useExchange: false,
    temperatureOverride: 0.7,
    maxTokensOverride: 1000
  },
  cryptoAgentSettings: {
    model: "crypto-agent-v1",
    apiUrl: "https://api.crypto.com/v1/ai/agents",
    version: "v1",
    chainId: 240, // Cronos ZkEVM Testnet
    useCryptoData: false,
    useWalletAnalysis: false,
    useMagicLink: false,
    enableTracing: false
  },
  customization: {
    cursorStyle: "default",
    enableCustomCursor: false
  }
};

export default function Settings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [nodeDialogOpen, setNodeDialogOpen] = useState(false);
  const [currentRate, setCurrentRate] = useState<number>(0.12);
  const [isRateLoading, setIsRateLoading] = useState(false);
  const [cursorStyle, setCursorStyle] = useState<CursorStyle>(settings.customization?.cursorStyle || 'default');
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
          },
          exchangeRateAPIKeys: {
            ...DEFAULT_SETTINGS.exchangeRateAPIKeys,
            ...(parsedSettings.exchangeRateAPIKeys || {})
          },
          feeRateSettings: {
            ...DEFAULT_SETTINGS.feeRateSettings,
            ...(parsedSettings.feeRateSettings || {})
          },
          customization: {
            ...DEFAULT_SETTINGS.customization,
            ...(parsedSettings.customization || {})
          }
        });
      } catch (e) {
        console.error("Error parsing settings:", e);
        setSettings(DEFAULT_SETTINGS);
      }
    }
  }, []);
  
  // Update local cursorStyle state when settings change
  useEffect(() => {
    if (settings.customization?.cursorStyle) {
      setCursorStyle(settings.customization.cursorStyle);
    }
  }, [settings.customization?.cursorStyle]);

  // Apply cursor style when settings change
  useEffect(() => {
    const customization = settings.customization || { enableCustomCursor: false, cursorStyle: 'default' };
    const { enableCustomCursor, cursorStyle: settingsCursorStyle } = customization;
    
    // Remove all cursor classes first
    document.body.classList.remove(
      'cursor-default',
      'cursor-doge-meme',
      'cursor-doge-coin',
      'cursor-doge-glasses',
      'cursor-ghost-sheet',
      'cursor-boo-ghost',
      'cursor-middle-finger',
      'cursor-doge-simple'
    );
    
    // Apply the selected cursor style if enabled
    if (enableCustomCursor && settingsCursorStyle) {
      document.body.classList.add(`cursor-${settingsCursorStyle}`);
      
      // Log the applied cursor style
      console.log(`Applied cursor style from settings: ${settingsCursorStyle}`);
      
      // Remove any direct style that might interfere with our cursor classes
      document.body.style.removeProperty('cursor');
    } else {
      document.body.classList.add('cursor-default');
      document.body.style.cursor = 'default';
    }
  }, [settings.customization]);
  
  // Fetch exchange rate when component mounts or when API keys change
  useEffect(() => {
    // Always fetch exchange rate on mount, even if there are no API keys
    fetchCurrentExchangeRate();
  }, []);
  
  // Set up auto-refresh interval based on user settings
  useEffect(() => {
    // Don't auto-update if manual override is enabled
    if (settings.manualRateOverride) {
      return;
    }
    
    const updateInterval = parseInt(settings.exchangeUpdateFrequency || "180000", 10);
    const intervalId = setInterval(() => {
      fetchCurrentExchangeRate();
    }, updateInterval);
    
    return () => {
      clearInterval(intervalId);
    };
  }, [settings.exchangeUpdateFrequency, settings.manualRateOverride]);

  // Function to fetch current exchange rate
  const fetchCurrentExchangeRate = async () => {
    setIsRateLoading(true);
    let rateSource = "";
    try {
      // First try to get the rate from our backend API (which handles caching and multiple providers)
      try {
        const response = await fetch('/api/exchange-rate/doge');
        if (response.ok) {
          const data = await response.json();
          if (data && data.rate) {
            console.log(`Exchange rate fetched (source: ${data.source}): $${data.rate}`);
            setCurrentRate(data.rate);
            rateSource = data.source || "api";
            // Display toast notification for rate update
            toast({
              title: "Exchange rate updated",
              description: `Current DOGE/USD rate: $${data.rate.toFixed(5)}`,
            });
            setIsRateLoading(false);
            return data.rate;
          }
        }
      } catch (error) {
        console.log("Backend API unavailable, falling back to direct API calls");
      }
      
      // Try Gemini Exchange API if enabled and key exists
      if (settings.geminiSettings?.useExchange && settings.exchangeRateAPIKeys?.gemini) {
        try {
          // Gemini uses "DOGEUSD" symbol for Dogecoin/USD pair
          const response = await fetch(
            `https://api.gemini.com/v1/pubticker/dogeusd`,
            {
              headers: {
                'X-GEMINI-APIKEY': settings.exchangeRateAPIKeys.gemini
              }
            }
          );
          if (response.ok) {
            const data = await response.json();
            if (data && data.last) {
              const rate = parseFloat(data.last);
              console.log(`Exchange rate fetched (source: gemini): $${rate}`);
              setCurrentRate(rate);
              rateSource = "gemini";
              // Display toast notification for rate update
              toast({
                title: "Exchange rate updated",
                description: `Current DOGE/USD rate from Gemini: $${rate.toFixed(5)}`,
                variant: "default"
              });
              setIsRateLoading(false);
              return rate;
            }
          }
        } catch (error) {
          console.log("Gemini API failed, trying next source:", error);
        }
      }
      
      // Try CoinGecko if API key exists
      if (settings.exchangeRateAPIKeys?.coingecko) {
        try {
          const response = await fetch(
            `https://api.coingecko.com/api/v3/simple/price?ids=dogecoin&vs_currencies=usd&x_cg_api_key=${settings.exchangeRateAPIKeys.coingecko}`
          );
          if (response.ok) {
            const data = await response.json();
            if (data.dogecoin && data.dogecoin.usd) {
              console.log(`Exchange rate fetched (source: coingecko): $${data.dogecoin.usd}`);
              setCurrentRate(data.dogecoin.usd);
              rateSource = "coingecko";
              setIsRateLoading(false);
              return data.dogecoin.usd;
            }
          }
        } catch (error) {
          console.log("CoinGecko API failed, trying next source");
        }
      }
      
      // Fall back to SoChain
      if (settings.exchangeRateAPIKeys?.sochain) {
        try {
          const response = await fetch(
            `https://sochain.com/api/v2/get_price/DOGE/USD?api_key=${settings.exchangeRateAPIKeys.sochain}`
          );
          if (response.ok) {
            const data = await response.json();
            if (data.data && data.data.prices && data.data.prices[0].price) {
              const rate = parseFloat(data.data.prices[0].price);
              console.log(`Exchange rate fetched (source: sochain): $${rate}`);
              setCurrentRate(rate);
              rateSource = "sochain";
              setIsRateLoading(false);
              return rate;
            }
          }
        } catch (error) {
          console.log("SoChain API failed, trying next source");
        }
      }
      
      // Use a simulated or fallback rate only if enabled or all else has failed
      if (settings.preferHtmlFallback) {
        try {
          // Define a baseline rate from stored settings or a reasonable default
          const baseRate = parseFloat(settings.manualExchangeRate || "0.12");
          
          // Generate a slightly randomized rate to simulate market fluctuations
          // within a realistic range (based on historical DOGE volatility)
          const hourOfDay = new Date().getHours();
          const dayOfWeek = new Date().getDay();
          
          // Apply small predictable variations based on time to simulate
          // real market patterns (higher during US market hours)
          let timeBasedFactor = 1.0;
          
          // Weekday US market hours boost
          if (dayOfWeek >= 1 && dayOfWeek <= 5 && hourOfDay >= 9 && hourOfDay <= 16) {
            timeBasedFactor += 0.01; // Slight boost during market hours
          }
          
          // Small random noise factor
          const noiseLevel = 0.02; // 2% max variation
          const randomNoise = (Math.random() * noiseLevel * 2) - noiseLevel;
          
          // Combine factors
          const simulatedRate = baseRate * timeBasedFactor * (1 + randomNoise);
          
          // Round to 5 decimal places for display
          const rate = Math.round(simulatedRate * 100000) / 100000;
          setCurrentRate(rate);
          rateSource = "simulation";
          setIsRateLoading(false);
          
          console.log(`Exchange rate updated (source: default-mode): $${rate}`);
          return rate;
        } catch (error) {
          console.error("Simulation failed:", error);
        }
      }
      
      // If all else fails, use manual rate from settings
      setCurrentRate(parseFloat(settings.manualExchangeRate || "0.12"));
      rateSource = "manual";
      return parseFloat(settings.manualExchangeRate || "0.12");
    } catch (error) {
      console.error("Error fetching exchange rate:", error);
      // Fallback to manual rate
      setCurrentRate(parseFloat(settings.manualExchangeRate || "0.12"));
      rateSource = "manual";
      return parseFloat(settings.manualExchangeRate || "0.12");
    } finally {
      setIsRateLoading(false);
    }
  };

  const handleCursorStyleChange = (style: CursorStyle) => {
    setCursorStyle(style);
    
    // Create updated settings object
    const updatedSettings: Settings = {
      ...settings,
      customization: {
        ...settings.customization,
        cursorStyle: style,
        enableCustomCursor: true
      }
    };
    
    // Update settings with the new cursor style
    setSettings(updatedSettings);
    
    // Save settings to localStorage for persistence
    localStorage.setItem("doge_settings", JSON.stringify(updatedSettings));
    
    // Simulate a storage event to update other components
    window.dispatchEvent(new StorageEvent("storage", {
      key: "doge_settings",
      newValue: JSON.stringify(updatedSettings)
    }));
    
    // Apply the cursor style immediately
    document.body.classList.remove(
      'cursor-default',
      'cursor-doge-meme',
      'cursor-doge-coin',
      'cursor-doge-glasses',
      'cursor-ghost-sheet',
      'cursor-boo-ghost',
      'cursor-middle-finger',
      'cursor-doge-simple'
    );
    document.body.classList.add(`cursor-${style}`);
    document.body.style.removeProperty('cursor');
    
    console.log(`Applied cursor style: ${style}`);
  };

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
      <h1 className="text-3xl font-bold mb-6 stable-gold-glow">Settings</h1>
      
      <Tabs defaultValue="profile" className="w-full">
        <div className="relative mb-6 bg-muted rounded-md">
          <div className="absolute inset-y-0 right-0 w-8 pointer-events-none bg-gradient-to-l from-muted to-transparent" />
          <TabsList className="w-full overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1">
            <TabsTrigger value="profile" className="flex-shrink-0 min-w-[100px] snap-start doge-button-glow">Profile</TabsTrigger>
            <TabsTrigger value="ai" className="flex-shrink-0 min-w-[100px] snap-start doge-button-glow">AI Assistant</TabsTrigger>
            <TabsTrigger value="exchange" className="flex-shrink-0 min-w-[100px] snap-start doge-button-glow">Exchange Rate</TabsTrigger>
            <TabsTrigger value="node" className="flex-shrink-0 min-w-[100px] snap-start doge-button-glow">Node Config</TabsTrigger>
            <TabsTrigger value="security" className="flex-shrink-0 min-w-[100px] snap-start doge-button-glow">Security</TabsTrigger>
            <TabsTrigger value="customize" className="flex-shrink-0 min-w-[100px] snap-start doge-button-glow">Customize App</TabsTrigger>
            <TabsTrigger value="backup" className="flex-shrink-0 min-w-[100px] snap-start doge-button-glow">Backup</TabsTrigger>
            {localStorage.getItem('doge_demo_mode') === 'true' && (
              <TabsTrigger value="testing" className="flex-shrink-0 min-w-[100px] snap-start bg-purple-100 dark:bg-purple-900/30 doge-button-glow">
                Testing
              </TabsTrigger>
            )}
          </TabsList>
        </div>
        
        <TabsContent value="profile" className="space-y-6">
          <div className="w-full">
            <Card>
              <CardHeader>
                <CardTitle className="stable-gold-glow">User Profile</CardTitle>
                <CardDescription>
                  Manage your personal information and wallet settings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-4 text-center">
                  <div className="mb-6 inline-block">
                    <div className="w-24 h-24 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center mx-auto border-2 border-amber-500">
                      <div className="text-3xl text-amber-800 dark:text-amber-200">
                        <span className="text-amber-700">{localStorage.getItem("doge_user_profile") ? 
                            JSON.parse(localStorage.getItem("doge_user_profile") || "{}").username?.charAt(0).toUpperCase() || "D" : "D"}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-lg font-medium">
                      {localStorage.getItem("doge_user_profile") ? 
                        JSON.parse(localStorage.getItem("doge_user_profile") || "{}").username || "Doge User" : "Doge User"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {localStorage.getItem("doge_user_profile") ? 
                        new Date(JSON.parse(localStorage.getItem("doge_user_profile") || "{}").createdAt).toLocaleDateString() : "New User"}
                    </p>
                  </div>
                  
                  <Button 
                    onClick={() => {
                      window.location.href = "/settings/profile";
                    }}
                    className="mt-4 doge-button-glow"
                  >
                    Edit Profile
                  </Button>
                  
                  <p className="mt-8 text-sm text-muted-foreground">
                    For full profile management, please edit your profile in the dedicated profile page.
                    This ensures all your profile data is properly saved and secured.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="ai" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="stable-gold-glow">DogeSeekAI Settings</CardTitle>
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
              
              {/* Model Switching Helper Card */}
              <Card className="mt-4 mb-2 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2 stable-gold-glow">
                    <Bot className="h-5 w-5 text-amber-600" />
                    Model Switching
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  <p>To enable the model switcher in DogeSeekAI:</p>
                  <ol className="list-decimal list-inside mt-2 space-y-1">
                    <li>Select <strong>Enhanced Mode</strong> above</li>
                    <li>Configure <strong>at least one AI provider</strong> below (even with test keys)</li>
                    <li>The model switcher will appear in the DogeSeekAI chat header</li>
                  </ol>
                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 doge-button-glow"
                      onClick={() => {
                        // Run the fix-settings.js code directly
                        const script = document.createElement('script');
                        script.src = '/fix-settings.js';
                        document.body.appendChild(script);
                        
                        // Remove the script after execution
                        script.onload = () => {
                          document.body.removeChild(script);
                          
                          // Refresh the settings display
                          const savedSettings = localStorage.getItem("doge_settings");
                          if (savedSettings) {
                            try {
                              setSettings(JSON.parse(savedSettings));
                              toast({
                                title: "Model Switching Enabled",
                                description: "DogeSeekAI has been configured for model switching!",
                                variant: "default"
                              });
                            } catch (e) {
                              console.error("Error parsing settings:", e);
                            }
                          }
                        };
                      }}
                    >
                      Auto-Configure Model Switching
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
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
                        <SelectItem value="public">Default Public Model</SelectItem>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="anthropic">Anthropic</SelectItem>
                        <SelectItem value="claude">Claude</SelectItem>
                        <SelectItem value="gemini">Gemini</SelectItem>
                        <SelectItem value="grok">Grok AI</SelectItem>
                        <SelectItem value="perplexity">Perplexity</SelectItem>
                        <SelectItem value="mistral">Mistral AI</SelectItem>
                        <SelectItem value="replit">Replit AI</SelectItem>
                        <SelectItem value="cryptoAgent">Crypto.com AI Agent</SelectItem>
                        <SelectItem value="custom">Custom Model</SelectItem>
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
                  
                  {settings.preferredAIProvider === "anthropic" && (
                    <div className="space-y-2">
                      <Label>Anthropic API Key</Label>
                      <Input 
                        type="password"
                        value={settings.apiKeys.anthropic || ""} 
                        onChange={(e) => setSettings({
                          ...settings, 
                          apiKeys: {...settings.apiKeys, anthropic: e.target.value}
                        })}
                        placeholder="sk-ant-..." 
                      />
                    </div>
                  )}
                  
                  {settings.preferredAIProvider === "claude" && (
                    <div className="space-y-2">
                      <Label>Claude API Key</Label>
                      <Input 
                        type="password"
                        value={settings.apiKeys.claude || ""} 
                        onChange={(e) => setSettings({
                          ...settings, 
                          apiKeys: {...settings.apiKeys, claude: e.target.value}
                        })}
                        placeholder="claude-..." 
                      />
                    </div>
                  )}
                  
                  {settings.preferredAIProvider === "gemini" && (
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label>Gemini API Key</Label>
                        <Input 
                          type="password"
                          value={settings.apiKeys.gemini || ""} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            apiKeys: {...settings.apiKeys, gemini: e.target.value}
                          })}
                          placeholder="AIza..." 
                        />
                        <p className="text-sm text-muted-foreground">
                          Get your API key from <a href="https://ai.google.dev/" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google AI Studio</a>
                        </p>
                      </div>
                      
                      <Separator className="my-4" />
                      
                      <div className="space-y-2">
                        <Label>Gemini Model</Label>
                        <Select
                          value={settings.geminiSettings?.model || "gemini-1.5-flash"}
                          onValueChange={(value) => setSettings({
                            ...settings,
                            geminiSettings: {
                              ...settings.geminiSettings,
                              model: value
                            }
                          })}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select Gemini Model" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gemini-1.5-flash">Gemini 1.5 Flash (Free)</SelectItem>
                            <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro</SelectItem>
                            <SelectItem value="gemini-pro">Gemini Pro</SelectItem>
                            <SelectItem value="gemini-ultra">Gemini Ultra</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-sm text-muted-foreground">
                          Gemini 1.5 Flash is available on the free tier, while other models require paid access.
                        </p>
                      </div>
                      
                      <div className="flex items-center space-x-2 pt-2">
                        <Checkbox 
                          id="use-exchange"
                          checked={settings.geminiSettings?.useExchange || false}
                          onCheckedChange={(checked) => setSettings({
                            ...settings,
                            geminiSettings: {
                              ...settings.geminiSettings,
                              useExchange: checked === true
                            }
                          })}
                        />
                        <label
                          htmlFor="use-exchange"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          Use Gemini Exchange API for Dogecoin price data
                        </label>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        When enabled, DogeSeekAI will use Gemini cryptocurrency exchange data for accurate Dogecoin price information.
                      </p>
                      
                      <div className="space-y-2 pt-2">
                        <Label>Advanced Settings</Label>
                        <Accordion type="single" collapsible className="w-full">
                          <AccordionItem value="advanced">
                            <AccordionTrigger>Model Parameters</AccordionTrigger>
                            <AccordionContent>
                              <div className="space-y-4 pt-2">
                                <div className="space-y-2">
                                  <div className="flex justify-between">
                                    <Label htmlFor="temperature">Temperature</Label>
                                    <span className="text-sm text-muted-foreground">
                                      {settings.geminiSettings?.temperatureOverride || 0.7}
                                    </span>
                                  </div>
                                  <Slider
                                    id="temperature"
                                    min={0}
                                    max={1}
                                    step={0.1}
                                    defaultValue={[settings.geminiSettings?.temperatureOverride || 0.7]}
                                    onValueChange={(value) => setSettings({
                                      ...settings,
                                      geminiSettings: {
                                        ...settings.geminiSettings,
                                        temperatureOverride: value[0]
                                      }
                                    })}
                                  />
                                  <p className="text-xs text-muted-foreground">
                                    Controls randomness: Lower values are more focused, higher values more creative.
                                  </p>
                                </div>
                                
                                <div className="space-y-2">
                                  <Label htmlFor="maxTokens">Max Output Tokens</Label>
                                  <Input
                                    id="maxTokens"
                                    type="number"
                                    min={1}
                                    max={8192}
                                    value={settings.geminiSettings?.maxTokensOverride || 1024}
                                    onChange={(e) => setSettings({
                                      ...settings,
                                      geminiSettings: {
                                        ...settings.geminiSettings,
                                        maxTokensOverride: parseInt(e.target.value) || 1024
                                      }
                                    })}
                                  />
                                  <p className="text-xs text-muted-foreground">
                                    Maximum length of the generated response.
                                  </p>
                                </div>
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      </div>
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
                  
                  {settings.preferredAIProvider === "perplexity" && (
                    <div className="space-y-2">
                      <Label>Perplexity API Key</Label>
                      <Input 
                        type="password"
                        value={settings.apiKeys.perplexity || ""} 
                        onChange={(e) => setSettings({
                          ...settings, 
                          apiKeys: {...settings.apiKeys, perplexity: e.target.value}
                        })}
                        placeholder="pplx-..." 
                      />
                    </div>
                  )}
                  
                  {settings.preferredAIProvider === "mistral" && (
                    <div className="space-y-2">
                      <Label>Mistral AI API Key</Label>
                      <Input 
                        type="password"
                        value={settings.apiKeys.mistral || ""} 
                        onChange={(e) => setSettings({
                          ...settings, 
                          apiKeys: {...settings.apiKeys, mistral: e.target.value}
                        })}
                        placeholder="xxxxxxxxxxxxxxxxxxxxxxxx" 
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
                  
                  {settings.preferredAIProvider === "cryptoAgent" && (
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label>OpenAI API Key for Crypto.com AI Agent</Label>
                        <Input 
                          type="password"
                          value={settings.apiKeys.openai || ""} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            apiKeys: {...settings.apiKeys, openai: e.target.value}
                          })}
                          placeholder="sk-..." 
                        />
                        <p className="text-sm text-muted-foreground">
                          Crypto.com AI Agent uses your OpenAI API key to function. Configure it above.
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Model</Label>
                        <Select
                          value={settings.cryptoAgentSettings?.model || "crypto-agent-v1"}
                          onValueChange={(value) => setSettings({
                            ...settings,
                            cryptoAgentSettings: {
                              ...settings.cryptoAgentSettings,
                              model: value
                            }
                          })}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select AI Agent Model" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="crypto-agent-v1">Crypto Agent v1</SelectItem>
                            <SelectItem value="crypto-agent-v1-pro">Crypto Agent v1 Pro</SelectItem>
                            <SelectItem value="crypto-agent-wallet">Crypto Agent Wallet Edition</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>API URL (Optional)</Label>
                        <Input 
                          value={settings.cryptoAgentSettings?.apiUrl || ""} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            cryptoAgentSettings: {
                              ...settings.cryptoAgentSettings,
                              apiUrl: e.target.value
                            }
                          })}
                          placeholder="https://api.crypto.com/v1/ai/agents" 
                        />
                        <p className="text-sm text-muted-foreground">
                          Only change if you're using a custom endpoint or different region.
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>API Version (Optional)</Label>
                        <Input 
                          value={settings.cryptoAgentSettings?.version || ""} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            cryptoAgentSettings: {
                              ...settings.cryptoAgentSettings,
                              version: e.target.value
                            }
                          })}
                          placeholder="v1" 
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Blockchain Network</Label>
                        <div className="pt-1">
                          <ChainSelector
                            selectedChainId={settings.cryptoAgentSettings?.chainId || 240}
                            onSelectChain={(chainId) => setSettings({
                              ...settings,
                              cryptoAgentSettings: {
                                ...settings.cryptoAgentSettings,
                                chainId: chainId
                              }
                            })}
                            showTestnets={true}
                          />
                        </div>
                        <p className="text-sm text-muted-foreground mt-3">
                          Select a blockchain network for queries and wallet operations.
                          <span className="font-medium text-amber-600 dark:text-amber-400"> Dogecoin networks are prioritized </span> 
                          for optimal DogeSeekAI experience, but other chains are also available.
                        </p>
                      </div>
                      
                      <div className="flex items-center space-x-2 pt-2">
                        <Switch
                          id="use-crypto-data"
                          checked={settings.cryptoAgentSettings?.useCryptoData || false}
                          onCheckedChange={(checked) => setSettings({
                            ...settings,
                            cryptoAgentSettings: {
                              ...settings.cryptoAgentSettings,
                              useCryptoData: checked
                            }
                          })}
                        />
                        <Label htmlFor="use-crypto-data">
                          Use Crypto Market Data Capabilities
                        </Label>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        When enabled, DogeSeekAI will use Crypto.com's market data API for accurate cryptocurrency price information.
                      </p>
                      
                      <div className="flex items-center space-x-2 pt-2">
                        <Switch
                          id="use-wallet-analysis"
                          checked={settings.cryptoAgentSettings?.useWalletAnalysis || false}
                          onCheckedChange={(checked) => setSettings({
                            ...settings,
                            cryptoAgentSettings: {
                              ...settings.cryptoAgentSettings,
                              useWalletAnalysis: checked
                            }
                          })}
                        />
                        <Label htmlFor="use-wallet-analysis">
                          Enable Wallet Analysis
                        </Label>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        When enabled, DogeSeekAI can analyze wallet addresses for transaction history, balance, and risk assessment.
                      </p>
                    </div>
                  )}
                  
                  {settings.preferredAIProvider === "custom" && (
                    <>
                      <div className="space-y-2">
                        <Label>Custom Model API Key</Label>
                        <Input 
                          type="password"
                          value={settings.apiKeys.custom || ""} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            apiKeys: {...settings.apiKeys, custom: e.target.value}
                          })}
                          placeholder="Your API key" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Custom Model Endpoint</Label>
                        <Input 
                          value={settings.apiKeys.customEndpoint || ""} 
                          onChange={(e) => setSettings({
                            ...settings, 
                            apiKeys: {...settings.apiKeys, customEndpoint: e.target.value}
                          })}
                          placeholder="https://api.example.com/v1" 
                        />
                      </div>
                    </>
                  )}
                </>
              )}
              
              <Button onClick={handleSaveSettings} className="doge-button-glow">Save AI Settings</Button>
            </CardContent>
          </Card>
          
          <div className="text-sm text-muted-foreground mt-4">
            <p className="mb-2"><strong>Note:</strong> API keys are stored in your browser's local storage and are never sent to our servers.</p>
            <p>In local mode, DogeSeekAI provides basic information about Dogecoin and wallet features. Enhanced mode adds web search and more advanced capabilities.</p>
          </div>
        </TabsContent>
        
        <TabsContent value="customize" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="stable-gold-glow">Customize App</CardTitle>
              <CardDescription>
                Personalize your Đegentralized experience with custom cursors and visual themes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Custom Cursor Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/20">
                  <div className="flex items-center space-x-3">
                    <MousePointer className="h-5 w-5 text-primary" />
                    <div>
                      <h4 className="text-sm font-medium">Custom Doge Cursor</h4>
                      <p className="text-xs text-muted-foreground">Use fun Doge-themed cursor styles</p>
                    </div>
                  </div>
                  <Switch 
                    id="enable-custom-cursor"
                    checked={settings.customization?.enableCustomCursor || false}
                    onCheckedChange={(checked) => {
                      // Apply cursor immediately
                      if (!checked) {
                        // Disable custom cursor
                        document.body.classList.remove(
                          'cursor-default',
                          'cursor-doge-meme',
                          'cursor-doge-coin',
                          'cursor-doge-glasses',
                          'cursor-ghost-sheet',
                          'cursor-boo-ghost',
                          'cursor-middle-finger',
                          'cursor-doge-simple'
                        );
                        document.body.classList.add('cursor-default');
                        document.body.style.removeProperty('cursor');
                        
                        console.log("Custom cursor disabled");
                      } else if (settings.customization?.cursorStyle && 
                                settings.customization.cursorStyle !== "default") {
                        // Re-enable previously selected cursor
                        document.body.classList.remove(
                          'cursor-default',
                          'cursor-doge-meme',
                          'cursor-doge-coin',
                          'cursor-doge-glasses',
                          'cursor-ghost-sheet',
                          'cursor-boo-ghost',
                          'cursor-middle-finger',
                          'cursor-doge-simple'
                        );
                        document.body.classList.add(`cursor-${settings.customization.cursorStyle}`);
                        document.body.style.removeProperty('cursor');
                        
                        console.log(`Custom cursor re-enabled: ${settings.customization.cursorStyle}`);
                      } else {
                        // No previous selection, default to doge-meme
                        document.body.classList.remove(
                          'cursor-default',
                          'cursor-doge-meme',
                          'cursor-doge-coin',
                          'cursor-doge-glasses',
                          'cursor-ghost-sheet',
                          'cursor-boo-ghost',
                          'cursor-middle-finger',
                          'cursor-doge-simple'
                        );
                        document.body.classList.add('cursor-doge-meme');
                        document.body.style.removeProperty('cursor');
                        
                        console.log("Custom cursor enabled with default: doge-meme");
                      }
                      
                      // Update settings
                      setSettings({
                        ...settings,
                        customization: {
                          ...settings.customization,
                          enableCustomCursor: checked,
                          // If enabling and no valid style is set, default to doge-meme
                          cursorStyle: checked ? 
                            (settings.customization?.cursorStyle === "default" ? 
                              "doge-meme" as CursorStyle : (settings.customization?.cursorStyle || "doge-meme" as CursorStyle)) 
                            : "default" as CursorStyle
                        }
                      });
                      
                      // Save to localStorage
                      const updatedSettings: Settings = {
                        ...settings,
                        customization: {
                          ...settings.customization,
                          enableCustomCursor: checked,
                          cursorStyle: checked ? 
                            (settings.customization?.cursorStyle === "default" ? 
                              "doge-meme" as CursorStyle : (settings.customization?.cursorStyle || "doge-meme" as CursorStyle)) 
                            : "default" as CursorStyle
                        }
                      };
                      localStorage.setItem("doge_settings", JSON.stringify(updatedSettings));
                    }}
                  />
                </div>
                
                {settings.customization?.enableCustomCursor && (
                  <div className="mt-4 space-y-4">
                    <Label>Select Cursor Style</Label>
                    {/* Preview area at the top for better visibility */}
                    <div className="bg-gradient-to-b from-amber-100/30 to-orange-100/30 dark:from-amber-900/20 dark:to-orange-900/20 p-4 rounded-lg mb-6">
                      <div className="flex items-center mb-2">
                        <MousePointer className="w-5 h-5 text-primary mr-2" />
                        <h4 className="font-medium">Live Cursor Preview</h4>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">Move your cursor over these areas to see your custom cursor style in action</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className={`border border-dashed border-amber-300 dark:border-amber-700 rounded-lg h-24 flex items-center justify-center cursor-preview-area bg-background/70 hover:bg-background/90 transition-colors cursor-${settings.customization?.cursorStyle || 'default'}`}>
                          <span className="text-muted-foreground">Hover here</span>
                        </div>
                        <div className={`border border-dashed border-amber-300 dark:border-amber-700 rounded-lg h-24 flex items-center justify-center cursor-preview-area bg-background/70 hover:bg-background/90 transition-colors cursor-${settings.customization?.cursorStyle || 'default'}`}>
                          <button className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-md">
                            Click me
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4">
                      
                      <div 
                        className={cn(
                          "border rounded-lg p-4 flex flex-col items-center space-y-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          settings.customization?.cursorStyle === "doge-meme" && settings.customization?.enableCustomCursor ? "border-primary bg-accent/30" : "border-muted"
                        )}
                        onClick={() => {
                          // Apply cursor style immediately
                          document.body.classList.remove(
                            'cursor-default',
                            'cursor-doge-meme',
                            'cursor-doge-coin',
                            'cursor-doge-glasses',
                            'cursor-ghost-sheet',
                            'cursor-boo-ghost',
                            'cursor-middle-finger',
                            'cursor-doge-simple'
                          );
                          document.body.classList.add('cursor-doge-meme');
                          
                          // Update settings
                          const updatedSettings = {
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "doge-meme" as CursorStyle,
                              enableCustomCursor: true
                            }
                          };
                          
                          // Save the updated settings
                          setSettings(updatedSettings);
                          
                          // Remove any direct cursor style that might interfere
                          document.body.style.removeProperty('cursor');
                          
                          // Save settings to localStorage for persistence
                          localStorage.setItem("doge_settings", JSON.stringify(updatedSettings));
                          
                          console.log("Applied cursor style: doge-meme");
                        }}
                      >
                        <div className="w-16 h-16 flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 rounded cursor-doge-meme relative">
                          <span className="text-2xl">🐕</span>
                          <div className="absolute bottom-1 right-1 text-xs bg-primary/20 px-1 rounded text-primary-foreground">Meme</div>
                        </div>
                        <span className="text-sm font-medium">Doge Meme</span>
                      </div>
                      
                      <div 
                        className={cn(
                          "border rounded-lg p-4 flex flex-col items-center space-y-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          settings.customization?.cursorStyle === "doge-coin" && settings.customization?.enableCustomCursor ? "border-primary bg-accent/30" : "border-muted"
                        )}
                        onClick={() => {
                          // Apply cursor style immediately
                          document.body.classList.remove(
                            'cursor-default',
                            'cursor-doge-meme',
                            'cursor-doge-coin',
                            'cursor-doge-glasses',
                            'cursor-ghost-sheet',
                            'cursor-boo-ghost',
                            'cursor-middle-finger',
                            'cursor-doge-simple'
                          );
                          document.body.classList.add('cursor-doge-coin');
                          
                          // Update settings
                          const updatedSettings: Settings = {
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "doge-coin" as CursorStyle,
                              enableCustomCursor: true
                            }
                          };
                          
                          // Save the updated settings
                          setSettings(updatedSettings);
                          
                          // Remove any direct cursor style that might interfere
                          document.body.style.removeProperty('cursor');
                          
                          // Save settings to localStorage for persistence
                          localStorage.setItem("doge_settings", JSON.stringify(updatedSettings));
                          
                          console.log("Applied cursor style: doge-coin");
                        }}
                      >
                        <div className="w-16 h-16 flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 rounded cursor-doge-coin relative">
                          <span className="text-2xl">🪙</span>
                          <div className="absolute bottom-1 right-1 text-xs bg-primary/20 px-1 rounded text-primary-foreground">Coin</div>
                        </div>
                        <span className="text-sm font-medium">Dogecoin</span>
                      </div>
                      
                      <div 
                        className={cn(
                          "border rounded-lg p-4 flex flex-col items-center space-y-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          settings.customization?.cursorStyle === "doge-glasses" && settings.customization?.enableCustomCursor ? "border-primary bg-accent/30" : "border-muted"
                        )}
                        onClick={() => {
                          // Apply cursor style immediately
                          document.body.classList.remove(
                            'cursor-default',
                            'cursor-doge-meme',
                            'cursor-doge-coin',
                            'cursor-doge-glasses',
                            'cursor-ghost-sheet',
                            'cursor-boo-ghost'
                          );
                          document.body.classList.add('cursor-doge-glasses');
                          
                          // Update settings
                          setSettings({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "doge-glasses" as CursorStyle,
                              enableCustomCursor: true
                            }
                          });
                          
                          // Remove any direct cursor style that might interfere
                          document.body.style.removeProperty('cursor');
                          
                          // Save settings to localStorage for persistence
                          localStorage.setItem("doge_settings", JSON.stringify({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "doge-glasses" as CursorStyle,
                              enableCustomCursor: true
                            }
                          }));
                          
                          console.log("Applied cursor style: doge-glasses");
                        }}
                      >
                        <div className="w-16 h-16 flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 rounded cursor-doge-glasses relative">
                          <span className="text-2xl">😎</span>
                          <div className="absolute bottom-1 right-1 text-xs bg-primary/20 px-1 rounded text-primary-foreground">MLG</div>
                        </div>
                        <span className="text-sm font-medium">MLG Glasses</span>
                      </div>
                      
                      {/* Ghost Sheet Cursor */}
                      <div 
                        className={cn(
                          "border rounded-lg p-4 flex flex-col items-center space-y-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          settings.customization?.cursorStyle === "ghost-sheet" && settings.customization?.enableCustomCursor ? "border-primary bg-accent/30" : "border-muted"
                        )}
                        onClick={() => {
                          // Apply cursor style immediately
                          document.body.classList.remove(
                            'cursor-default',
                            'cursor-doge-meme',
                            'cursor-doge-coin',
                            'cursor-doge-glasses',
                            'cursor-ghost-sheet',
                            'cursor-boo-ghost'
                          );
                          document.body.classList.add('cursor-ghost-sheet');
                          
                          // Update settings
                          setSettings({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "ghost-sheet" as CursorStyle,
                              enableCustomCursor: true
                            }
                          });
                          
                          // Remove any direct cursor style that might interfere
                          document.body.style.removeProperty('cursor');
                          
                          // Save settings to localStorage for persistence
                          localStorage.setItem("doge_settings", JSON.stringify({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "ghost-sheet" as CursorStyle,
                              enableCustomCursor: true
                            }
                          }));
                          
                          console.log("Applied cursor style: ghost-sheet");
                        }}
                      >
                        <div className="w-16 h-16 flex items-center justify-center bg-slate-100 dark:bg-slate-900/30 rounded cursor-ghost-sheet relative">
                          <span className="text-2xl">👻</span>
                          <div className="absolute bottom-1 right-1 text-xs bg-primary/20 px-1 rounded text-primary-foreground">GHOST</div>
                        </div>
                        <span className="text-sm font-medium">Ghost Sheet</span>
                      </div>
                      
                      {/* Boo Ghost Cursor */}
                      <div 
                        className={cn(
                          "border rounded-lg p-4 flex flex-col items-center space-y-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          settings.customization?.cursorStyle === "boo-ghost" && settings.customization?.enableCustomCursor ? "border-primary bg-accent/30" : "border-muted"
                        )}
                        onClick={() => {
                          // Apply cursor style immediately
                          document.body.classList.remove(
                            'cursor-default',
                            'cursor-doge-meme',
                            'cursor-doge-coin',
                            'cursor-doge-glasses',
                            'cursor-ghost-sheet',
                            'cursor-boo-ghost',
                            'cursor-middle-finger',
                            'cursor-doge-simple'
                          );
                          document.body.classList.add('cursor-boo-ghost');
                          
                          // Update settings
                          setSettings({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "boo-ghost" as CursorStyle,
                              enableCustomCursor: true
                            }
                          });
                          
                          // Remove any direct cursor style that might interfere
                          document.body.style.removeProperty('cursor');
                          
                          // Save settings to localStorage for persistence
                          localStorage.setItem("doge_settings", JSON.stringify({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "boo-ghost" as CursorStyle,
                              enableCustomCursor: true
                            }
                          }));
                          
                          console.log("Applied cursor style: boo-ghost");
                        }}
                      >
                        <div className="w-16 h-16 flex items-center justify-center bg-purple-100 dark:bg-purple-900/30 rounded cursor-boo-ghost relative">
                          <span className="text-2xl">👻</span>
                          <div className="absolute bottom-1 right-1 text-xs bg-primary/20 px-1 rounded text-primary-foreground">BOO</div>
                        </div>
                        <span className="text-sm font-medium">Boo Ghost</span>
                      </div>
                      
                      {/* Middle Finger Cursor */}
                      <div 
                        className={cn(
                          "border rounded-lg p-4 flex flex-col items-center space-y-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          settings.customization?.cursorStyle === "middle-finger" && settings.customization?.enableCustomCursor ? "border-primary bg-accent/30" : "border-muted"
                        )}
                        onClick={() => {
                          // Apply cursor style immediately
                          document.body.classList.remove(
                            'cursor-default',
                            'cursor-doge-meme',
                            'cursor-doge-coin',
                            'cursor-doge-glasses',
                            'cursor-ghost-sheet',
                            'cursor-boo-ghost',
                            'cursor-middle-finger',
                            'cursor-doge-simple'
                          );
                          document.body.classList.add('cursor-middle-finger');
                          
                          // Update settings
                          setSettings({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "middle-finger" as CursorStyle,
                              enableCustomCursor: true
                            }
                          });
                          
                          // Remove any direct cursor style that might interfere
                          document.body.style.removeProperty('cursor');
                          
                          // Save settings to localStorage for persistence
                          localStorage.setItem("doge_settings", JSON.stringify({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "middle-finger" as CursorStyle,
                              enableCustomCursor: true
                            }
                          }));
                          
                          console.log("Applied cursor style: middle-finger");
                        }}
                      >
                        <div className="w-16 h-16 flex items-center justify-center bg-red-100 dark:bg-red-900/30 rounded cursor-middle-finger relative">
                          <span className="text-2xl">🖕</span>
                          <div className="absolute bottom-1 right-1 text-xs bg-primary/20 px-1 rounded text-primary-foreground">YO</div>
                        </div>
                        <span className="text-sm font-medium">Middle Finger</span>
                      </div>
                      
                      {/* Simple Doge Cursor */}
                      <div 
                        className={cn(
                          "border rounded-lg p-4 flex flex-col items-center space-y-2 cursor-pointer hover:bg-accent/50 transition-colors",
                          settings.customization?.cursorStyle === "doge-simple" && settings.customization?.enableCustomCursor ? "border-primary bg-accent/30" : "border-muted"
                        )}
                        onClick={() => {
                          // Apply cursor style immediately
                          document.body.classList.remove(
                            'cursor-default',
                            'cursor-doge-meme',
                            'cursor-doge-coin',
                            'cursor-doge-glasses',
                            'cursor-ghost-sheet',
                            'cursor-boo-ghost',
                            'cursor-middle-finger',
                            'cursor-doge-simple'
                          );
                          document.body.classList.add('cursor-doge-simple');
                          
                          // Update settings
                          setSettings({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "doge-simple" as CursorStyle,
                              enableCustomCursor: true
                            }
                          });
                          
                          // Remove any direct cursor style that might interfere
                          document.body.style.removeProperty('cursor');
                          
                          // Save settings to localStorage for persistence
                          localStorage.setItem("doge_settings", JSON.stringify({
                            ...settings,
                            customization: {
                              ...settings.customization,
                              cursorStyle: "doge-simple" as CursorStyle,
                              enableCustomCursor: true
                            }
                          }));
                          
                          console.log("Applied cursor style: doge-simple");
                        }}
                      >
                        <div className="w-16 h-16 flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 rounded cursor-doge-simple relative">
                          <span className="text-2xl">🐕</span>
                          <div className="absolute bottom-1 right-1 text-xs bg-primary/20 px-1 rounded text-primary-foreground">SVG</div>
                        </div>
                        <span className="text-sm font-medium">Simple Doge</span>
                      </div>
                    </div>
                    

                  </div>
                )}
              </div>
              
              {/* Save Settings Button */}
              <div className="flex justify-end pt-4">
                <Button 
                  onClick={handleSaveSettings}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                >
                  Save Cursor Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="node" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="stable-gold-glow">Node Configuration</CardTitle>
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
              <CardTitle className="stable-gold-glow">Backup & Restore</CardTitle>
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
                        <ShieldAlert className="h-5 w-5 text-amber-500 doge-glow" />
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
                        <SettingsIcon className="h-5 w-5 text-amber-500 doge-glow" />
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
                        <Database className="h-5 w-5 text-amber-500 doge-glow" />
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
                  <FileUp className="h-6 w-6 text-amber-500 doge-glow" />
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
                    <Upload className="h-12 w-12 mx-auto text-muted-foreground doge-glow" />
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
                      <ShieldAlert className="h-5 w-5 flex-shrink-0 mt-0.5 doge-glow" />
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
              
              {/* Reset Wallet Section */}
              <div className="border border-destructive/30 rounded-lg p-6 space-y-4 mt-8">
                <div className="flex items-center gap-2">
                  <Trash2 className="h-6 w-6 text-destructive doge-glow-red" />
                  <h3 className="text-lg font-medium text-destructive">Reset Wallet State</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Clear all wallet data, connection states, and cached information. This is useful for testing or when you want to start from scratch.
                </p>
                
                <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-md">
                  <p className="text-sm text-destructive flex items-start gap-2">
                    <ShieldAlert className="h-5 w-5 flex-shrink-0 mt-0.5 doge-glow-red" />
                    <span>
                      <strong>Warning:</strong> This action will remove all wallet data from your browser.
                      Make sure you have backed up any important wallet information before proceeding.
                    </span>
                  </p>
                </div>
                
                <div className="flex justify-center pt-2">
                  <ResetWalletButton 
                    variant="destructive"
                    size="lg"
                    showIcon={true}
                    className="w-full max-w-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="stable-gold-glow">Wallet Security</CardTitle>
              <CardDescription>
                Configure security options to protect your wallet
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PasswordProtectionSettings />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="exchange" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="stable-gold-glow">Exchange Rate API Settings</CardTitle>
                  <CardDescription>
                    Configure API keys for different exchange rate providers
                  </CardDescription>
                </div>
                <Badge variant="outline" className="bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800">
                  <div className="flex items-center gap-1">
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Default Mode
                  </div>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Exchange Rate Settings */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Key className="h-5 w-5 text-amber-500 doge-glow" />
                    <h3 className="text-lg font-medium">API Keys Configuration</h3>
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle size={16} className="text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">Add API keys to improve reliability and overcome rate limits when fetching exchange rates.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="coingecko-api">CoinGecko API Key</Label>
                    <Input 
                      id="coingecko-api"
                      type="password"
                      placeholder="CoinGecko API Key" 
                      value={settings.exchangeRateAPIKeys?.coingecko || ""}
                      onChange={(e) => setSettings({
                        ...settings,
                        exchangeRateAPIKeys: {
                          ...settings.exchangeRateAPIKeys,
                          coingecko: e.target.value
                        }
                      })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Used for reliable and high quota DOGE price data. 
                      <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer" className="text-primary ml-1">
                        Get API key
                      </a>
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="sochain-api">SoChain API Key</Label>
                    <Input 
                      id="sochain-api"
                      type="password"
                      placeholder="SoChain API Key" 
                      value={settings.exchangeRateAPIKeys?.sochain || ""}
                      onChange={(e) => setSettings({
                        ...settings,
                        exchangeRateAPIKeys: {
                          ...settings.exchangeRateAPIKeys,
                          sochain: e.target.value
                        }
                      })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Used for blockchain data and exchange rates. 
                      <a href="https://sochain.com/api" target="_blank" rel="noopener noreferrer" className="text-primary ml-1">
                        Get API key
                      </a>
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="blockchair-api">Blockchair API Key</Label>
                    <Input 
                      id="blockchair-api"
                      type="password"
                      placeholder="Blockchair API Key" 
                      value={settings.exchangeRateAPIKeys?.blockchair || ""}
                      onChange={(e) => setSettings({
                        ...settings,
                        exchangeRateAPIKeys: {
                          ...settings.exchangeRateAPIKeys,
                          blockchair: e.target.value
                        }
                      })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Used for additional price data and validation. 
                      <a href="https://blockchair.com/api" target="_blank" rel="noopener noreferrer" className="text-primary ml-1">
                        Get API key
                      </a>
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="binance-api">Binance API Key</Label>
                    <Input 
                      id="binance-api"
                      type="password"
                      placeholder="Binance API Key" 
                      value={settings.exchangeRateAPIKeys?.binance || ""}
                      onChange={(e) => setSettings({
                        ...settings,
                        exchangeRateAPIKeys: {
                          ...settings.exchangeRateAPIKeys,
                          binance: e.target.value
                        }
                      })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Used for real-time trading prices from Binance exchange. 
                      <a href="https://www.binance.com/en/support/faq/how-to-create-api-keys-on-binance-360002502072" target="_blank" rel="noopener noreferrer" className="text-primary ml-1">
                        Get API key
                      </a>
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="gemini-api">Gemini API Key</Label>
                    <Input 
                      id="gemini-api"
                      type="password"
                      placeholder="Gemini API Key" 
                      value={settings.exchangeRateAPIKeys?.gemini || ""}
                      onChange={(e) => setSettings({
                        ...settings,
                        exchangeRateAPIKeys: {
                          ...settings.exchangeRateAPIKeys,
                          gemini: e.target.value
                        }
                      })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Used for accurate Dogecoin market data from the Gemini exchange. 
                      <a href="https://exchange.gemini.com/settings/api" target="_blank" rel="noopener noreferrer" className="text-primary ml-1">
                        Get API key
                      </a>
                    </p>
                  </div>
                </div>
                
                <div className="space-y-2 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="h-5 w-5 text-amber-500 doge-glow" />
                      <h3 className="text-lg font-medium">Exchange Rate Settings</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative px-3 py-1 bg-amber-100 dark:bg-amber-900/30 rounded-md">
                        <div className="text-sm font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2">
                          <DollarSign className="h-3 w-3" />
                          {isRateLoading ? (
                            <span className="flex items-center gap-1">
                              <RefreshCw className="h-3 w-3 animate-spin" />
                              Updating...
                            </span>
                          ) : (
                            `${currentRate.toFixed(5)} USD/DOGE`
                          )}
                        </div>
                        {!settings.manualRateOverride && (
                          <div className="text-[10px] text-amber-600 dark:text-amber-400">
                            Auto-refreshes every {parseInt(settings.exchangeUpdateFrequency || "180000", 10) / 60000} min
                          </div>
                        )}
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-8 px-2"
                        onClick={fetchCurrentExchangeRate}
                        disabled={isRateLoading}
                      >
                        <RefreshCw className={`h-4 w-4 doge-glow ${isRateLoading ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="border rounded-md p-4 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="update-frequency">Auto-Update Frequency</Label>
                        <Select
                          value={settings.exchangeUpdateFrequency || "180000"}
                          onValueChange={(value) => setSettings({
                            ...settings,
                            exchangeUpdateFrequency: value
                          })}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="Frequency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="60000">1 minute</SelectItem>
                            <SelectItem value="180000">3 minutes</SelectItem>
                            <SelectItem value="300000">5 minutes</SelectItem>
                            <SelectItem value="900000">15 minutes</SelectItem>
                            <SelectItem value="3600000">1 hour</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <p className="text-xs text-muted-foreground">How often the exchange rate will be automatically updated</p>
                    </div>
                    
                    {/* Option to use Gemini Exchange API */}
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="use-gemini-exchange"
                          checked={settings.geminiSettings?.useExchange || false}
                          onCheckedChange={(checked) => setSettings({
                            ...settings,
                            geminiSettings: {
                              ...settings.geminiSettings,
                              useExchange: checked
                            }
                          })}
                        />
                        <Label htmlFor="use-gemini-exchange">Use Gemini Exchange API for Dogecoin price data</Label>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Uses the Gemini Exchange API (if key is provided above) for accurate Dogecoin price data
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="manual-rate-override"
                          checked={settings.manualRateOverride || false}
                          onCheckedChange={(checked) => setSettings({
                            ...settings,
                            manualRateOverride: checked
                          })}
                        />
                        <Label htmlFor="manual-rate-override">Manual Rate Override</Label>
                      </div>
                      
                      {settings.manualRateOverride && (
                        <div className="flex items-center gap-2 mt-2">
                          <Input
                            type="number"
                            step="0.00001"
                            min="0"
                            placeholder="0.12"
                            value={settings.manualExchangeRate || "0.12"}
                            onChange={(e) => setSettings({
                              ...settings,
                              manualExchangeRate: e.target.value
                            })}
                          />
                          <div className="text-sm whitespace-nowrap">USD/DOGE</div>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground">Set a fixed exchange rate to use instead of fetching from APIs</p>
                    </div>
                  </div>
                </div>

                {/* Network Fee Rate Settings Section */}
                <div className="space-y-2 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database className="h-5 w-5 text-amber-500 doge-glow" />
                      <h3 className="text-lg font-medium">Network Fee Rate Settings</h3>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="h-8 gap-1 text-xs"
                      onClick={async () => {
                        try {
                          // Try to fetch from API or use fallback logic
                          const response = await fetch('/api/fee-rate/doge');
                          if (response.ok) {
                            const data = await response.json();
                            if (data && data.rate) {
                              toast({
                                title: "Fee rate updated",
                                description: `Current fee rate: ${data.rate.toFixed(4)} DOGE/kB`,
                                variant: "default"
                              });
                            }
                          } else {
                            // Fallback to simulated fee calculation
                            const exchangeRate = parseFloat(localStorage.getItem('doge_exchange_rate') || '0.1');
                            // Base fee in USD (around 0.001-0.003 USD), divided by exchange rate to get DOGE
                            const feeInDoge = (0.0025 / exchangeRate);
                            toast({
                              title: "Fee rate updated",
                              description: `Estimated fee rate: ${feeInDoge.toFixed(4)} DOGE/kB`,
                              variant: "default"
                            });
                          }
                        } catch (error) {
                          console.error("Error fetching fee rate:", error);
                          toast({
                            title: "Error updating fee rate",
                            description: "Could not fetch current fee rate",
                            variant: "destructive"
                          });
                        }
                      }}
                    >
                      <RefreshCw size={14} className="mr-1 doge-glow" />
                      Refresh Fee Rate
                    </Button>
                  </div>
                  
                  <div className="border rounded-md p-4 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="fee-update-frequency">Fee Update Frequency (seconds)</Label>
                        <Select
                          value={settings.feeRateSettings?.feeUpdateFrequency || "30"}
                          onValueChange={(value) => setSettings({
                            ...settings,
                            feeRateSettings: {
                              ...settings.feeRateSettings,
                              feeUpdateFrequency: value
                            }
                          })}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="Frequency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="15">15 seconds</SelectItem>
                            <SelectItem value="30">30 seconds</SelectItem>
                            <SelectItem value="60">1 minute</SelectItem>
                            <SelectItem value="300">5 minutes</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <p className="text-xs text-muted-foreground">How frequently to check for network congestion and update fee rates</p>
                    </div>
                    
                    {/* Removed simulated fee rates when APIs fail option */}
                    
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="manual-fee-rate-override"
                          checked={settings.feeRateSettings?.manualFeeRateOverride || false}
                          onCheckedChange={(checked) => setSettings({
                            ...settings,
                            feeRateSettings: {
                              ...settings.feeRateSettings,
                              manualFeeRateOverride: checked
                            }
                          })}
                        />
                        <Label htmlFor="manual-fee-rate-override">Manual Fee Rate Override</Label>
                      </div>
                      
                      {settings.feeRateSettings?.manualFeeRateOverride && (
                        <div className="flex items-center gap-2 mt-2">
                          <Input
                            type="number"
                            step="0.001"
                            min="0.001"
                            placeholder="0.042"
                            value={settings.feeRateSettings?.baseFeeRate || "0.042"}
                            onChange={(e) => setSettings({
                              ...settings,
                              feeRateSettings: {
                                ...settings.feeRateSettings,
                                baseFeeRate: e.target.value
                              }
                            })}
                          />
                          <div className="text-sm whitespace-nowrap">DOGE/kB</div>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground">Set a fixed fee rate to use instead of dynamic network congestion-based rates</p>
                    </div>
                  </div>
                </div>
                
                <Button onClick={handleSaveSettings} className="w-full mt-4 doge-button-glow">
                  <Save className="h-4 w-4 mr-2 doge-glow" />
                  Save Exchange & Fee Settings
                </Button>
              </div>
              
              <div className="text-sm text-muted-foreground mt-4">
                <p><strong>Note:</strong> API keys are stored securely in your browser's local storage and never sent to our servers. Setting API keys provides higher reliability and better rate limits.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Testing Tab - Only visible in demo mode */}
        {localStorage.getItem('doge_demo_mode') === 'true' && (
          <TabsContent value="testing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 stable-gold-glow">
                  <ChevronsUpDown className="h-5 w-5 text-purple-500" />
                  Testing Options
                </CardTitle>
                <CardDescription>
                  These options are only available in demo mode for testing purposes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 space-y-4">
                  <div className="bg-purple-50 dark:bg-purple-900/30 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
                    <h3 className="text-lg font-medium mb-2 text-purple-700 dark:text-purple-300">Authentication Testing</h3>
                    <p className="text-sm text-purple-600 dark:text-purple-400 mb-4">
                      Test various authentication flows and security settings
                    </p>
                    <Button 
                      onClick={() => window.location.href = "/auth-test"}
                      className="bg-purple-500 hover:bg-purple-600 text-white doge-button-glow"
                    >
                      Open Auth Test Panel
                    </Button>
                  </div>
                  
                  <div className="rounded-lg border p-4">
                    <h3 className="text-lg font-medium mb-2">Test Credentials</h3>
                    <div className="space-y-2">
                      <div className="flex items-center">
                        <span className="font-medium min-w-[120px]">Test Username:</span>
                        <code className="bg-muted p-1 rounded">DeezNuts</code>
                      </div>
                      <div className="flex items-center">
                        <span className="font-medium min-w-[120px]">Test Password:</span>
                        <code className="bg-muted p-1 rounded">DOGECOIN</code> or <code className="bg-muted p-1 rounded">test</code>
                      </div>
                      <div className="flex items-center">
                        <span className="font-medium min-w-[120px]">Test PIN:</span>
                        <code className="bg-muted p-1 rounded">4269</code> or <code className="bg-muted p-1 rounded">test</code>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
