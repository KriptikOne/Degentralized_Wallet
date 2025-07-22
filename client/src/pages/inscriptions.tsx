import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { type Inscription } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Home, Send, CircleHelp, Loader2, Upload, FileUp, RefreshCw, ShoppingCart, History } from "lucide-react";
import { cn, isMagicNumber, formatPNL } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import confetti from 'canvas-confetti';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/wallet-context";
import { useExchangeRate, useFeeRate } from "@/lib/rate-service";
import { SiDogecoin } from "react-icons/si";

// Define a specific type for metadata
interface InscriptionMetadata {
  title?: string;
  description?: string;
  [key: string]: any; // Allow for other properties
}

type View = "collectibles" | "listings" | "history";

// Function to fetch current recommended network fee rate
async function fetchCurrentFeeRate(): Promise<number> {
  try {
    // Use wallet context fee rate service directly
    // This will ensure consistent fee rates across the app
    const response = await fetch('/api/fee-rate/doge');
    if (response.ok) {
      const data = await response.json();
      console.log(`Fee rate from API: ${data.rate} DOGE/kB (source: ${data.source})`);
      return data.rate;
    }
    
    // If API fails, use a reasonable default
    return 0.0117;
  } catch (error) {
    console.error("Error fetching fee rate:", error);
    return 0.0117; // Default fallback rate based on current network
  }
}

export default function Inscriptions() {
  const [, navigate] = useLocation();
  const [activeView, setActiveView] = useState<View>("collectibles");
  const [isBlinking, setIsBlinking] = useState(false);
  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // Use wallet context for balance
  const { balance, isLoading: walletLoading } = useWallet();
  
  // Use exchange rate service
  const { rate: dogePrice, isLoading: isExchangeRateLoading, update: updateExchangeRate } = useExchangeRate();
  
  // Use fee rate service
  const { rate: feeRate, isLoading: isRefreshingFee, update: refreshFeeRate } = useFeeRate();
  
  // Dialog states
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [inscribeDialogOpen, setInscribeDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isRateLoading, setIsRateLoading] = useState(false);
  const [recommendedFeeRate, setRecommendedFeeRate] = useState(0.042);
  
  // Form states
  const [sendData, setSendData] = useState({
    recipientAddress: "",
    inscription: "",
    feeRate: "0.042"
  });
  
  const [inscribeData, setInscribeData] = useState({
    recipientAddress: "DPhp7F8sxn6TH4f6EisX6iL8rn9ZVSVgAa",
    files: null as FileList | null,
    feeRate: "0.042",
    useCustomFee: false
  });
  
  // Example inscription IDs from Wonky - we'll use repeats but give them unique IDs
  const exampleInscriptionIds = [
    // Page 1
    "5c4e39b917b700ce2c9e4840130c825a8365e8b6ff516e82f7680f194f39ba78i0",
    "6b1ad2788d6933118dce167f5b59eaefea0b96cf26a893ee647c26849523e7d3i0",
    "c724722bdfbc159c9162dae0acc1e8eabb26cc08ea7b831d2fb9be02094a80a7i0",
    "2f007b97ae7b2d0543c28a421ec5f1072fba80eb7d38857eb39ea70c6998497bi0",
    "4f7823c3abd377bd7bcabcbac42d5a0c8045261666e8442852c3f19fd93bf77ai0",
    "d2f3a4a2945d3fbaa62664f4eea6634fb9828ec2285fcddcec5d86764f5b433bi0",
    "4f471dbd3639a8db5aecc7e61219d8cc39d4699835df0fbe65ecbff09fbc0236i0",
    "0925169e2761a170628a7b6fa5053d47934bd6b923a8252c02522f64e9f874bei0",
    "1ce4261a2e366f563e3b13f73fab6bfb4b21895b94c784b218ee6deecd24ddbfi0",
    "c4d4c0b41b4c2b5272cb08636d1b74e0ba59a4a257d0a030bb9b2d1d3755640bi0",
    // Page 2
    "5c4e39b917b700ce2c9e4840130c825a8365e8b6ff516e82f7680f194f39ba78i0", 
    "6b1ad2788d6933118dce167f5b59eaefea0b96cf26a893ee647c26849523e7d3i0",
    "c724722bdfbc159c9162dae0acc1e8eabb26cc08ea7b831d2fb9be02094a80a7i0",
    "2f007b97ae7b2d0543c28a421ec5f1072fba80eb7d38857eb39ea70c6998497bi0",
    "4f7823c3abd377bd7bcabcbac42d5a0c8045261666e8442852c3f19fd93bf77ai0",
    "d2f3a4a2945d3fbaa62664f4eea6634fb9828ec2285fcddcec5d86764f5b433bi0",
    "4f471dbd3639a8db5aecc7e61219d8cc39d4699835df0fbe65ecbff09fbc0236i0",
    "0925169e2761a170628a7b6fa5053d47934bd6b923a8252c02522f64e9f874bei0",
    "1ce4261a2e366f563e3b13f73fab6bfb4b21895b94c784b218ee6deecd24ddbfi0",
    "c4d4c0b41b4c2b5272cb08636d1b74e0ba59a4a257d0a030bb9b2d1d3755640bi0",
    // Page 3
    "5c4e39b917b700ce2c9e4840130c825a8365e8b6ff516e82f7680f194f39ba78i0",
    "6b1ad2788d6933118dce167f5b59eaefea0b96cf26a893ee647c26849523e7d3i0",
    "c724722bdfbc159c9162dae0acc1e8eabb26cc08ea7b831d2fb9be02094a80a7i0",
    "2f007b97ae7b2d0543c28a421ec5f1072fba80eb7d38857eb39ea70c6998497bi0",
    "4f7823c3abd377bd7bcabcbac42d5a0c8045261666e8442852c3f19fd93bf77ai0"
  ];
  
  // Get wallet data and inscriptions from wallet context (includes caching)
  const { 
    address: walletAddress, 
    inscriptions: cachedInscriptions, 
    refreshInscriptions,
    isInscriptionsLoading: inscriptionsLoading
  } = useWallet();
  
  // Use wallet context inscriptions data directly (already cached)
  const apiInscriptions = cachedInscriptions || [];
  const isLoading = inscriptionsLoading;
  
  // Add debugging and refresh on mount
  useEffect(() => {
    console.log("Inscriptions page mounted");
    console.log("Wallet address:", walletAddress);
    console.log("Cached inscriptions:", cachedInscriptions);
    console.log("Inscriptions loading:", inscriptionsLoading);
    
    // If we have an address but no inscriptions, refresh
    if (walletAddress && (!cachedInscriptions || cachedInscriptions.length === 0) && !inscriptionsLoading) {
      console.log("No cached inscriptions found, refreshing...");
      refreshInscriptions(false); // Don't show toast on initial load
    }
  }, [walletAddress, cachedInscriptions, inscriptionsLoading, refreshInscriptions]);

  // Create real Wonky inscriptions with correct content URLs
  const createWonkyInscriptions = (): Inscription[] => {
    // Use the IDs we have first
    const realWonkyInscriptions = exampleInscriptionIds.map((id, index) => {
      return {
        id: 1001 + index,
        walletId: 1,
        // Use the correct content URL format (not preview)
        content: `https://wonky-ord.dogeord.io/content/${id}`,
        type: "image" as const,
        metadata: {
          title: `Wonky #${index + 1}`,
          description: `Real Wonky inscription from Doginals`,
          inscriptionId: id
        },
        createdAt: new Date()
      };
    });
    
    // Add some Dicebear images to reach 25 total inscriptions for pagination
    const remainingCount = 25 - realWonkyInscriptions.length;
    const dicebearInscriptions = Array(remainingCount).fill(0).map((_, index) => {
      const id = 1001 + realWonkyInscriptions.length + index;
      // Use different Dicebear styles for visual variety
      const styles = ["identicon", "shapes", "thumbs", "bottts", "pixel-art"];
      const styleIndex = index % styles.length;
      const style = styles[styleIndex];
      
      return {
        id,
        walletId: 1,
        content: `https://api.dicebear.com/7.x/${style}/svg?seed=wonky${id}`,
        type: "image" as const,
        metadata: {
          title: `Wonky #${realWonkyInscriptions.length + index + 1}`,
          description: `Example Wonky inscription`
        },
        createdAt: new Date()
      };
    });
    
    return [...realWonkyInscriptions, ...dicebearInscriptions];
  };
  
  // Function to check if an inscription is a DRC-20 token
  const isDRC20Inscription = async (inscription: Inscription): Promise<boolean> => {
    try {
      // Check if content is a text inscription
      const metadata = inscription.metadata || {};
      const contentType = (metadata as any)?.contentType?.toLowerCase() || '';
      
      // Only check text inscriptions
      if (!contentType.includes('text')) {
        return false;
      }
      
      // Get the title and description for initial check
      const title = (metadata as any)?.title || '';
      const description = (metadata as any)?.description || '';
      
      // Quick check using title patterns first (most efficient)
      if (/shibescription.*\d+/i.test(title)) {
        try {
          // Fetch the actual content to check for DRC-20 JSON
          const contentUrl = inscription.content;
          if (contentUrl) {
            const response = await fetch(contentUrl);
            if (response.ok) {
              const content = await response.text();
              
              // Check if content contains DRC-20 JSON pattern
              const drc20ContentPattern = /\{\s*"p"\s*:\s*"drc-?20"/i;
              if (drc20ContentPattern.test(content)) {
                console.log(`Filtering out DRC-20 inscription: ${title} (${inscription.id}) - Content: ${content.substring(0, 100)}`);
                return true;
              }
            }
          }
        } catch (fetchError) {
          console.warn('Error fetching inscription content for DRC-20 check:', fetchError);
        }
      }
      
      // Fallback to checking title/description patterns
      const textToCheck = `${title} ${description}`.toLowerCase();
      const basicDRC20Patterns = [
        /\bdrc-?20\b/i,               // drc-20 or drc20 anywhere in title/description
        /"protocol"\s*:\s*"drc-?20"/i // "protocol":"drc-20"
      ];
      
      const isDRC20 = basicDRC20Patterns.some(pattern => pattern.test(textToCheck));
      
      if (isDRC20) {
        console.log(`Filtering out DRC-20 inscription (pattern match): ${title} (${inscription.id})`);
      }
      
      return isDRC20;
      
    } catch (error) {
      console.warn('Error checking DRC-20 pattern:', error);
      return false;
    }
  };

  // Create filtered inscriptions with async filtering
  const [filteredInscriptions, setFilteredInscriptions] = useState<Inscription[]>([]);
  const [lastProcessedInscriptions, setLastProcessedInscriptions] = useState<string>('');
  
  useEffect(() => {
    const filterInscriptions = async () => {
      console.log("Filtering inscriptions...");
      console.log("API inscriptions:", apiInscriptions);
      
      if (!apiInscriptions || apiInscriptions.length === 0) {
        console.log("No API inscriptions to filter");
        setFilteredInscriptions([]);
        setLastProcessedInscriptions('');
        return;
      }
      
      // Create a stable hash to detect real changes
      const currentHash = JSON.stringify(apiInscriptions.map(i => i.id));
      console.log("Current hash:", currentHash);
      console.log("Last processed hash:", lastProcessedInscriptions);
      console.log("Filtered inscriptions count:", filteredInscriptions.length);
      
      if (currentHash === lastProcessedInscriptions) {
        console.log("No changes in inscriptions, skipping processing");
        return; // No changes, skip processing
      }
      
      console.log(`Starting filtering of ${apiInscriptions.length} inscriptions`);
      const filtered = [];
      for (const inscription of apiInscriptions) {
        console.log(`Checking inscription: ${inscription.id}`);
        const isBlocked = await isDRC20Inscription(inscription);
        if (!isBlocked) {
          console.log(`Adding inscription to filtered list: ${inscription.id}`);
          filtered.push(inscription);
        } else {
          console.log(`Filtering out DRC-20 inscription: ${inscription.id}`);
        }
      }
      console.log(`Filtered result: ${filtered.length} inscriptions`);
      setFilteredInscriptions(filtered);
      setLastProcessedInscriptions(currentHash);
    };
    
    filterInscriptions();
  }, [apiInscriptions, lastProcessedInscriptions]);

  // Use the filtered inscriptions that have async DRC-20 filtering applied
  const allInscriptions = filteredInscriptions;
  
  // Add debugging for render state
  console.log("Render state:");
  console.log("All inscriptions count:", allInscriptions.length);
  console.log("All inscriptions:", allInscriptions);
  
  // Pagination logic
  const totalPages = Math.ceil(allInscriptions.length / itemsPerPage);
  const paginatedInscriptions = allInscriptions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  
  console.log("Paginated inscriptions count:", paginatedInscriptions.length);
  console.log("Paginated inscriptions:", paginatedInscriptions);
  
  // Calculate USD value from wallet balance and exchange rate
  const balanceValue = parseFloat(balance || "0");
  const walletValueUSD = balanceValue * dogePrice;
  
  // This calculated value will replace the hardcoded price
  const price = walletValueUSD || 0;
  
  // For demo purposes we'll keep the PNL static
  const pnl = 39.76;

  // Listen for settings changes
  useEffect(() => {
    // Function to handle storage changes (when settings are updated)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'doge_settings') {
        // If the settings have changed and the dialog is open, update the fee rate
        if (inscribeDialogOpen) {
          refreshFeeRate();
        }
      }
    };
    
    // Add event listener for storage changes
    window.addEventListener('storage', handleStorageChange);
    
    // Clean up event listener on component unmount
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [inscribeDialogOpen]);

  // Utility function to update fee rates
  const updateFeeRate = async () => {
    setIsRateLoading(true);
    try {
      const rate = await fetchCurrentFeeRate();
      setRecommendedFeeRate(rate);
      
      // Also update the fee rate in inscribeData if not using custom fee
      if (!inscribeData.useCustomFee) {
        setInscribeData(prevData => ({
          ...prevData,
          feeRate: rate.toString()
        }));
      }
      
      // Update sendData fee rate too for consistency
      setSendData(prevData => ({
        ...prevData,
        feeRate: rate.toString()
      }));
      
      // Show toast notification for fee rate update
      toast({
        title: "Fee rate updated",
        description: `Current recommended rate: ${rate.toFixed(4)} DOGE/kB`,
      });
      
    } catch (error) {
      console.error("Failed to update fee rate:", error);
      toast({
        title: "Fee rate estimation",
        description: "Using default fee rate (0.042 DOGE/kB)",
        variant: "default"
      });
    } finally {
      setIsRateLoading(false);
    }
  };
  
  // Fetch recommended fee rate when dialog opens
  useEffect(() => {
    if (inscribeDialogOpen) {
      refreshFeeRate();
    }
  }, [inscribeDialogOpen, inscribeData.useCustomFee, refreshFeeRate]);
  
  // Also fetch fee rate on component mount
  useEffect(() => {
    refreshFeeRate();
  }, [refreshFeeRate]);

  useEffect(() => {
    if (isMagicNumber(price)) {
      // Trigger confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });

      // Start blinking effect
      setIsBlinking(true);
      const blinkInterval = setInterval(() => {
        setIsBlinking(prev => !prev);
      }, 500);

      // Stop blinking after 6 seconds
      const blinkTimeout = setTimeout(() => {
        clearInterval(blinkInterval);
        setIsBlinking(false);
      }, 6000);

      return () => {
        clearInterval(blinkInterval);
        clearTimeout(blinkTimeout);
      };
    }
  }, [price]);

  // Check for loading states from all sources
  if (isLoading || walletLoading || isExchangeRateLoading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <div className="animate-pulse">Loading wallet and inscriptions...</div>
      </div>
    );
  }

  const formattedPNL = formatPNL(pnl);

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 space-y-6 mb-16">
        {/* Balance Display with Fee Rate */}
        <div className="text-center mb-2 relative">
          <div className="relative inline-block">
            <SiDogecoin className="h-16 w-16 sm:h-24 sm:w-24 mx-auto text-primary mb-2 stable-gold-glow" />
          </div>
          
          {/* Current Dogecoin Price - moved to top right */}
          <div 
            className="absolute top-0 right-0 sm:right-4 bg-[#FEF5D4] dark:bg-[#2B2312] border border-amber-300/50 dark:border-amber-700/50 text-amber-900 dark:text-amber-200 px-2.5 py-1.5 rounded-full text-sm font-medium shadow-sm flex items-center gap-1.5 cursor-pointer"
            onClick={() => updateExchangeRate()}
          >
            <SiDogecoin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 stable-gold-glow" />
            <span>${dogePrice.toFixed(4)}</span>
            {isExchangeRateLoading && <RefreshCw className="h-3.5 w-3.5 animate-spin ml-1 doge-glow" />}
          </div>
          
          {/* Refresh Button - moved below exchange rate */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute top-12 right-0 sm:right-4 text-primary h-8 w-8" 
            onClick={() => refreshFeeRate()}
            disabled={isRefreshingFee}
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshingFee ? 'animate-spin' : ''} doge-glow`} />
          </Button>
          <h1 
            className={cn(
              "text-4xl font-bold transition-colors",
              isMagicNumber(balanceValue) && isBlinking ? "text-primary" : "",
            )}
          >
            Ð{balanceValue}
          </h1>
          <p className="text-muted-foreground bg-amber-100/20 dark:bg-amber-950/40 text-black dark:text-amber-400 inline-block px-2 py-1 rounded-md">
            ${(balanceValue * dogePrice).toFixed(2)} USD
          </p>
          <p className="text-xs mt-1 text-muted-foreground">
            Fee Rate: {feeRate} DOGE/kB
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">
          <Button 
            variant="outline" 
            className="flex-1 max-w-[120px] flex items-center gap-1 border-[#E6C388] dark:border-primary doge-button-glow"
            onClick={() => setSendDialogOpen(true)}
          >
            <Send className="h-4 w-4 doge-glow" />
            Send
          </Button>
          <Button 
            variant="outline" 
            className="flex-1 max-w-[120px] flex items-center gap-1 border-[#E6C388] dark:border-primary doge-button-glow"
            onClick={() => setInscribeDialogOpen(true)}
          >
            <FileUp className="h-4 w-4 doge-glow" />
            Inscribe
          </Button>
        </div>

        {/* View Tabs */}
        <div className="flex border-b">
          {["Collectibles", "Listings", "History"].map((view) => (
            <button
              key={view}
              className={cn(
                "flex-1 pb-2 text-sm font-medium border-b-2 transition-colors",
                activeView.toLowerCase() === view.toLowerCase()
                  ? "border-primary text-primary stable-gold-glow"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setActiveView(view.toLowerCase() as View)}
            >
              {view}
            </button>
          ))}
        </div>

        {/* Content */}
        {activeView === "collectibles" && (
          <>
            {paginatedInscriptions.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {paginatedInscriptions.map((inscription: Inscription) => (
                  <Card key={inscription.id} className="overflow-hidden">
                    <CardContent className="p-0">
                      <AspectRatio ratio={1}>
                        <div className="relative w-full h-full bg-amber-900/20 flex items-center justify-center overflow-hidden">
                          {/* Simplified loading/display approach */}
                          <div className="absolute inset-0 bg-gradient-to-br from-amber-800/30 to-amber-950/30 flex items-center justify-center">
                            <div className="text-amber-400 font-wonky text-lg">{(inscription.metadata as InscriptionMetadata)?.title}</div>
                          </div>
                          
                          {/* Comprehensive content type handling for all file types */}
                          {(() => {
                            const contentType = (inscription.metadata as any)?.contentType?.toLowerCase() || '';
                            const contentUrl = inscription.content;
                            
                            // HTML content - use iframe with sandbox
                            if (contentType.startsWith('text/html')) {
                              return (
                                <iframe
                                  src={contentUrl}
                                  title={(inscription.metadata as InscriptionMetadata)?.title || "Inscription"}
                                  className="w-full h-full z-10 border-0"
                                  sandbox="allow-scripts allow-same-origin"
                                />
                              );
                            }
                            
                            // Plain text content - use iframe with white background
                            if (contentType.startsWith('text/plain') || contentType.startsWith('text/')) {
                              return (
                                <iframe
                                  src={contentUrl}
                                  title={(inscription.metadata as InscriptionMetadata)?.title || "Inscription"}
                                  className="w-full h-full z-10 border-0 bg-white text-black"
                                />
                              );
                            }
                            
                            // Image content - support all image formats (png, jpg, jpeg, gif, svg, webp, etc.)
                            if (contentType.startsWith('image/')) {
                              return (
                                <img
                                  src={contentUrl}
                                  alt={(inscription.metadata as InscriptionMetadata)?.title || "Inscription"}
                                  className="object-contain w-full h-full z-10"
                                  onLoad={() => {
                                    console.log(`Successfully loaded image (${contentType}): ${contentUrl}`);
                                  }}
                                  onError={(e) => {
                                    console.error(`Failed to load image (${contentType}): ${contentUrl}`);
                                    (e.target as HTMLImageElement).style.display = "none";
                                  }}
                                />
                              );
                            }
                            
                            // Video content - support all video formats (mp4, webm, avi, mov, etc.)
                            if (contentType.startsWith('video/')) {
                              return (
                                <video
                                  src={contentUrl}
                                  title={(inscription.metadata as InscriptionMetadata)?.title || "Inscription"}
                                  className="w-full h-full z-10"
                                  controls
                                  preload="metadata"
                                  onLoadedData={() => {
                                    console.log(`Successfully loaded video (${contentType}): ${contentUrl}`);
                                  }}
                                  onError={(e) => {
                                    console.error(`Failed to load video (${contentType}): ${contentUrl}`);
                                  }}
                                >
                                  Your browser does not support video playback.
                                </video>
                              );
                            }
                            
                            // Audio content - support all audio formats (mp3, wav, ogg, flac, etc.)
                            if (contentType.startsWith('audio/')) {
                              return (
                                <div className="w-full h-full z-10 flex flex-col items-center justify-center bg-amber-900/10">
                                  <div className="text-amber-700 text-center mb-4">
                                    <div className="text-sm font-medium">Audio Inscription</div>
                                    <div className="text-xs opacity-70">{contentType}</div>
                                  </div>
                                  <audio
                                    src={contentUrl}
                                    className="w-full max-w-xs"
                                    controls
                                    preload="metadata"
                                    onLoadedData={() => {
                                      console.log(`Successfully loaded audio (${contentType}): ${contentUrl}`);
                                    }}
                                    onError={(e) => {
                                      console.error(`Failed to load audio (${contentType}): ${contentUrl}`);
                                    }}
                                  >
                                    Your browser does not support audio playback.
                                  </audio>
                                </div>
                              );
                            }
                            
                            // PDF documents
                            if (contentType.includes('pdf')) {
                              return (
                                <iframe
                                  src={contentUrl}
                                  title={(inscription.metadata as InscriptionMetadata)?.title || "PDF Inscription"}
                                  className="w-full h-full z-10 border-0"
                                />
                              );
                            }
                            
                            // JSON data
                            if (contentType.includes('json') || contentType.includes('javascript')) {
                              return (
                                <iframe
                                  src={contentUrl}
                                  title={(inscription.metadata as InscriptionMetadata)?.title || "Data Inscription"}
                                  className="w-full h-full z-10 border-0 bg-gray-900 text-green-400"
                                />
                              );
                            }
                            
                            // CSS stylesheets
                            if (contentType.includes('css')) {
                              return (
                                <iframe
                                  src={contentUrl}
                                  title={(inscription.metadata as InscriptionMetadata)?.title || "CSS Inscription"}
                                  className="w-full h-full z-10 border-0 bg-white text-black"
                                />
                              );
                            }
                            
                            // Unknown or unsupported content types - show info and try generic display
                            return (
                              <div className="w-full h-full z-10 flex flex-col items-center justify-center bg-amber-900/10 text-amber-700">
                                <div className="text-center mb-4">
                                  <div className="text-sm font-medium">Unknown Content Type</div>
                                  <div className="text-xs opacity-70">{contentType || 'No type detected'}</div>
                                  <div className="text-xs opacity-50 mt-2">Attempting generic display...</div>
                                </div>
                                <iframe
                                  src={contentUrl}
                                  title={(inscription.metadata as InscriptionMetadata)?.title || "Unknown Inscription"}
                                  className="w-full h-32 border border-amber-300/30 rounded"
                                  onLoad={() => {
                                    console.log(`Generic display loaded for unknown type (${contentType}): ${contentUrl}`);
                                  }}
                                  onError={(e) => {
                                    console.error(`Failed to load unknown content type (${contentType}): ${contentUrl}`);
                                  }}
                                />
                              </div>
                            );
                          })()}
                        </div>
                      </AspectRatio>
                      <div className="p-2">
                        <h3 className="text-sm font-medium truncate stable-gold-glow">
                          {(inscription.metadata as InscriptionMetadata)?.title || "Inscription"}
                        </h3>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              // Empty state for inscriptions
              <div className="p-8 text-center border rounded-lg bg-muted/10">
                <FileUp className="w-12 h-12 mx-auto text-muted-foreground opacity-20 mb-4 doge-glow" />
                <h3 className="text-lg font-medium mb-2 stable-gold-glow">No Inscriptions Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Such empty! Create your first inscription to see it here.
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="border-[#E6C388] dark:border-primary doge-button-glow"
                  onClick={() => setInscribeDialogOpen(true)}
                >
                  <FileUp className="h-4 w-4 mr-2 doge-glow" />
                  Create Inscription
                </Button>
              </div>
            )}
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex justify-center mt-4 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-[#E6C388] dark:border-primary doge-button-glow"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <div className="flex items-center">
                  <span className="text-sm stable-gold-glow">
                    Page {currentPage} of {totalPages}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-[#E6C388] dark:border-primary doge-button-glow"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}

        {activeView === "listings" && (
          <div className="space-y-4">
            {/* Empty state for listings */}
            <div className="p-8 text-center border rounded-lg bg-muted/10">
              <ShoppingCart className="w-12 h-12 mx-auto text-muted-foreground opacity-20 mb-4 doge-glow" />
              <h3 className="text-lg font-medium mb-2 stable-gold-glow">No Listings Yet</h3>
              <p className="text-muted-foreground mb-4">
                No inscriptions are currently listed for sale. Check back later!
              </p>
            </div>
          </div>
        )}

        {activeView === "history" && (
          <div className="space-y-4">
            {/* Empty state for history */}
            <div className="p-8 text-center border rounded-lg bg-muted/10">
              <History className="w-12 h-12 mx-auto text-muted-foreground opacity-20 mb-4 doge-glow" />
              <h3 className="text-lg font-medium mb-2 stable-gold-glow">No Transaction History</h3>
              <p className="text-muted-foreground mb-4">
                Your inscription transaction history will appear here once you create or receive some inscriptions.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation - Home button centered */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2 stable-gold-glow"
            onClick={() => navigate("/")}
          >
            <Home className="h-5 w-5 mb-1 doge-glow" />
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
      
      {/* Send Inscription Dialog */}
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="dark:text-primary text-xl font-bold">Send Doginal</DialogTitle>
            <DialogDescription className="dark:text-primary/70">
              Transfer your Doginal inscription to another wallet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 p-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendInscription" className="text-lg font-medium text-amber-900 dark:text-amber-400">Inscription ID</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Inscription ID",
                      description: "The unique identifier of the Doginal inscription you want to send. This ID represents the specific digital asset on the Dogecoin blockchain.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5 doge-glow" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Select which Doginal inscription to send</p>
              <Input
                id="sendInscription"
                value={sendData.inscription}
                onChange={(e) => setSendData({ ...sendData, inscription: e.target.value })}
                placeholder="e.g., 1a2b3c4d5e6f7g8h9i0j"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendAddress" className="text-lg font-medium text-amber-900 dark:text-amber-400">Recipient Address</Label>
                <button 
                  type="button" 
                  className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                  onClick={() => {
                    toast({
                      title: "Recipient Address",
                      description: "Enter the Dogecoin wallet address of the person you're sending the inscription to. Double-check this address as transactions cannot be reversed once sent.",
                      duration: 8000,
                    });
                  }}
                >
                  <CircleHelp className="h-5 w-5 doge-glow" />
                </button>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">The wallet address that will receive the inscription</p>
              <Input
                id="sendAddress"
                value={sendData.recipientAddress}
                onChange={(e) => setSendData({ ...sendData, recipientAddress: e.target.value })}
                placeholder="DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="sendFeeRate" className="text-lg font-medium text-amber-900 dark:text-amber-400">Network Fee</Label>
                <div className="flex items-center space-x-2">
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={async () => {
                      try {
                        // Call the fee rate API
                        const response = await fetch('/api/fee-rate/doge');
                        if (response.ok) {
                          const data = await response.json();
                          if (data && data.rate) {
                            setSendData({ ...sendData, feeRate: data.rate.toFixed(4) });
                            toast({
                              title: "Fee rate updated",
                              description: `Current recommended fee: ${data.rate.toFixed(4)} DOGE/kB`,
                              variant: "default"
                            });
                          }
                        } else {
                          // Fallback to local rate calculation
                          const currentRate = await fetchCurrentFeeRate();
                          setSendData({ ...sendData, feeRate: currentRate.toFixed(4) });
                          toast({
                            title: "Fee rate updated",
                            description: `Current recommended fee: ${currentRate.toFixed(4)} DOGE/kB`,
                            variant: "default"
                          });
                        }
                      } catch (error) {
                        console.error("Error updating fee rate:", error);
                        toast({
                          title: "Error updating fee rate",
                          description: "Could not fetch current network fee rate",
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <RefreshCw className="h-5 w-5 doge-glow" />
                  </button>
                  <button 
                    type="button" 
                    className="bg-amber-200/50 dark:bg-amber-900/50 text-amber-900 dark:text-amber-400 rounded-full p-1"
                    onClick={() => {
                      toast({
                        title: "Network Fee",
                        description: "The fee paid to miners to process your transaction on the Dogecoin blockchain. Higher fees can result in faster confirmation times.",
                        duration: 8000,
                      });
                    }}
                  >
                    <CircleHelp className="h-5 w-5 doge-glow" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-amber-700 dark:text-amber-500 mb-2">Transaction fee rate in DOGE/kB</p>
              <Input
                id="sendFeeRate"
                value={sendData.feeRate}
                onChange={(e) => setSendData({ ...sendData, feeRate: e.target.value })}
                placeholder="0.042"
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            <Button
              className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white p-6 text-lg font-bold mt-4"
              onClick={() => {
                setLoading(true);
                // Simulate sending
                setTimeout(() => {
                  setLoading(false);
                  setSendDialogOpen(false);
                  toast({
                    title: "Success",
                    description: "Inscription sent successfully!",
                  });
                }, 2000);
              }}
              disabled={loading || !sendData.inscription || !sendData.recipientAddress}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin doge-glow" />
                  Sending...
                </>
              ) : (
                "Send Inscription"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Inscribe Doginal Dialog */}
      <Dialog open={inscribeDialogOpen} onOpenChange={setInscribeDialogOpen}>
        <DialogContent className="bg-[#F5DEB3] dark:bg-[#322000] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="dark:text-primary text-xl font-bold">File Inscription</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 p-2">
            {/* File Upload Area */}
            <div className="border-2 border-dashed border-amber-400 dark:border-amber-700 rounded-lg p-6 text-center cursor-pointer bg-[#F8EED8]/50 dark:bg-[#483000]/50 hover:bg-[#F8EED8] dark:hover:bg-[#483000]/70 transition-colors">
              <label htmlFor="fileUpload" className="cursor-pointer flex flex-col items-center">
                <Upload className="h-10 w-10 text-amber-600 dark:text-amber-400 mb-2 doge-glow" />
                <p className="text-amber-800 dark:text-amber-300 font-medium">Click to select files, or drop your files here</p>
                <p className="text-sm text-amber-700 dark:text-amber-500 mt-2">Maximum 2500 files, if you want to inscribe more please split them into few batches</p>
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">Recommended: Keep files under 65kb and images at 500x500px for best compatibility</p>
                <input 
                  id="fileUpload" 
                  type="file" 
                  multiple 
                  className="hidden" 
                  onChange={(e) => setInscribeData({...inscribeData, files: e.target.files})}
                />
              </label>
            </div>
            
            {/* Recipient Address */}
            <div className="space-y-1.5">
              <Label htmlFor="inscribeAddress" className="text-lg font-medium text-amber-900 dark:text-amber-400">Recipient Address</Label>
              <Input
                id="inscribeAddress"
                value={inscribeData.recipientAddress}
                onChange={(e) => setInscribeData({ ...inscribeData, recipientAddress: e.target.value })}
                className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200 p-5 text-lg rounded-md"
              />
            </div>
            
            {/* Fee Options */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-medium text-amber-900 dark:text-amber-400">Network fee:</Label>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0"
                  onClick={async () => {
                    if (isRateLoading) return; // Prevent multiple clicks
                    
                    setIsRateLoading(true);
                    try {
                      const rate = await fetchCurrentFeeRate();
                      setRecommendedFeeRate(rate);
                      
                      // Also update form data if not using custom fee
                      if (!inscribeData.useCustomFee) {
                        setInscribeData(prevData => ({
                          ...prevData,
                          feeRate: rate.toString()
                        }));
                      }
                      
                      toast({
                        title: "Fee rate updated",
                        description: `Current recommended rate: ${rate.toFixed(4)} DOGE/kB`
                      });
                    } catch (error) {
                      console.error("Failed to update fee rate:", error);
                      toast({
                        title: "Failed to update rate",
                        description: "Using previous rate",
                        variant: "destructive"
                      });
                    } finally {
                      setIsRateLoading(false);
                    }
                  }}
                >
                  <RefreshCw className={`h-4 w-4 ${isRateLoading ? 'animate-spin' : ''} doge-glow`} />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <Button
                  type="button"
                  variant={!inscribeData.useCustomFee ? "default" : "outline"}
                  className={!inscribeData.useCustomFee 
                    ? "bg-amber-500 hover:bg-amber-600 text-white dark:bg-amber-600 dark:hover:bg-amber-700"
                    : "border-amber-500 text-amber-700 dark:border-amber-600 dark:text-amber-400"
                  }
                  onClick={() => {
                    // When switching to recommended fee, update to current recommended rate
                    setInscribeData(prev => ({
                      ...prev, 
                      useCustomFee: false,
                      feeRate: recommendedFeeRate.toString()
                    }))
                  }}
                >
                  <div className="text-center w-full">
                    <div className="flex items-center justify-center gap-1">
                      Recommended
                      {isRateLoading && <RefreshCw className="h-3 w-3 animate-spin doge-glow" />}
                    </div>
                    <div className="text-sm">
                      {recommendedFeeRate.toFixed(4)} doge/kB
                    </div>
                  </div>
                </Button>
                <Button
                  type="button"
                  variant={inscribeData.useCustomFee ? "default" : "outline"}
                  className={inscribeData.useCustomFee 
                    ? "bg-amber-500 hover:bg-amber-600 text-white dark:bg-amber-600 dark:hover:bg-amber-700"
                    : "border-amber-500 text-amber-700 dark:border-amber-600 dark:text-amber-400"
                  }
                  onClick={() => setInscribeData({...inscribeData, useCustomFee: true})}
                >
                  <div className="text-center w-full">
                    <div>Custom</div>
                    <div className="text-sm">Set your own rate</div>
                  </div>
                </Button>
              </div>
              
              {inscribeData.useCustomFee && (
                <div className="mt-3">
                  <Input
                    type="number"
                    step="0.001"
                    value={inscribeData.feeRate}
                    onChange={(e) => setInscribeData({...inscribeData, feeRate: e.target.value})}
                    className="bg-[#F8EED8] dark:bg-[#483000] border-amber-200 dark:border-amber-700 text-black dark:text-amber-200"
                  />
                </div>
              )}
            </div>
            
            <Button
              className="w-full bg-[#E6C388] hover:bg-[#D9B77A] dark:bg-primary dark:hover:bg-primary/90 text-black dark:text-white p-6 text-lg font-bold mt-4"
              onClick={() => {
                setLoading(true);
                // Simulate inscription
                setTimeout(() => {
                  setLoading(false);
                  setInscribeDialogOpen(false);
                  toast({
                    title: "Success",
                    description: "Files inscribed successfully!",
                  });
                }, 2000);
              }}
              disabled={loading || !inscribeData.files}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin doge-glow" />
                  Inscribing...
                </>
              ) : (
                "Inscribe"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}