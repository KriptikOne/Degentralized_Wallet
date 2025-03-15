import { useState, useEffect } from "react";
import { ChainInfo, ChainType, getMainnets, getTestnets } from "@/constants/chain.constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

interface ChainSelectorProps {
  selectedChainId?: number;
  onSelectChain: (chainId: number) => void;
  showTestnets?: boolean;
  className?: string;
}

export function ChainSelector({
  selectedChainId,
  onSelectChain,
  showTestnets = true,
  className
}: ChainSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [view, setView] = useState<"all" | "mainnets" | "testnets">("all");
  const [mainnets, setMainnets] = useState<ChainInfo[]>([]);
  const [testnets, setTestnets] = useState<ChainInfo[]>([]);
  const [filteredChains, setFilteredChains] = useState<ChainInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Get the currently selected chain
  const selectedChain = filteredChains.find(chain => chain.id === selectedChainId);

  // Fetch chains from the server
  useEffect(() => {
    async function fetchChains() {
      try {
        setIsLoading(true);
        
        // Use the local constants first (they should be loaded already)
        let mainnetChains = getMainnets();
        let testnetChains = getTestnets();
        
        // Sort chains to prioritize Dogecoin chains
        const sortChains = (chains: ChainInfo[]) => {
          // Helper function to check if it's a Dogecoin chain
          const isDogecoinChain = (chain: ChainInfo) => 
            chain.name.toLowerCase().includes("doge") || 
            chain.shortName.toLowerCase().includes("doge") ||
            chain.currencySymbol.toLowerCase().includes("doge") ||
            chain.type === ChainType.DOGECOIN;
          
          // Special fix for Laika testnet - force testnet flag if name contains testnet or test
          chains = chains.map(chain => {
            // Clone the chain to avoid modifying the original reference
            const chainClone = { ...chain };
            
            // Apply specific fixes for common misclassifications
            if (chainClone.name.toLowerCase().includes("laika")) {
              if (chainClone.name.toLowerCase().includes("testnet") || 
                  chainClone.name.toLowerCase().includes("test net")) {
                chainClone.testnet = true;
              }
              
              // Special case for Laika with specific chain ID
              if (chainClone.id === 6942 && !chainClone.name.toLowerCase().includes("mainnet")) {
                chainClone.testnet = true;
              }
            }
            
            return chainClone;
          });
          
          // Separate Dogecoin chains from others
          const dogeChains = chains.filter(isDogecoinChain);
          const otherChains = chains.filter(c => !isDogecoinChain(c));
          
          // Return Dogecoin chains first, then others
          return [...dogeChains, ...otherChains];
        };
        
        // Sort both mainnet and testnet chains
        mainnetChains = sortChains(mainnetChains);
        testnetChains = sortChains(testnetChains);
        
        setMainnets(mainnetChains);
        setTestnets(testnetChains);
        
        // Update filtered chains based on current view
        updateFilteredChains(mainnetChains, testnetChains, view, searchQuery);
        
        setIsLoading(false);
      } catch (error) {
        console.error("Error loading chains:", error);
        setIsLoading(false);
      }
    }

    fetchChains();
  }, []);

  // Update filtered chains when search query or view changes
  useEffect(() => {
    updateFilteredChains(mainnets, testnets, view, searchQuery);
  }, [searchQuery, view, mainnets, testnets]);

  // Helper function to update filtered chains
  function updateFilteredChains(
    mainnetChains: ChainInfo[],
    testnetChains: ChainInfo[],
    currentView: string,
    query: string
  ) {
    let chains: ChainInfo[] = [];
    
    // Fix for Laika testnet - ensure chain categorization is correct
    // Apply this before determining which chains to show
    const fixTestnets = (chains: ChainInfo[]): ChainInfo[] => {
      return chains.map(chain => {
        // Clone the chain to avoid modifying the original reference
        const chainClone = { ...chain };
        
        // Check for Laika testnet specifically - misclassified as mainnet sometimes
        if (chainClone.name.toLowerCase().includes("laika")) {
          if (chainClone.name.toLowerCase().includes("testnet") || 
              chainClone.name.toLowerCase().includes("test net")) {
            chainClone.testnet = true;
          }
          
          // Chain ID 6942 is the Laika testnet ID
          if (chainClone.id === 6942 && !chainClone.name.toLowerCase().includes("mainnet")) {
            chainClone.testnet = true;
          }
        }
        
        return chainClone;
      });
    };
    
    // Apply the fixes
    const fixedMainnetChains = fixTestnets(mainnetChains);
    const fixedTestnetChains = fixTestnets(testnetChains);
    
    // Re-filter the fixed chains to make sure they're in the right category
    const properMainnets = fixedMainnetChains.filter(chain => !chain.testnet);
    const properTestnets = [...fixedTestnetChains, ...fixedMainnetChains.filter(chain => chain.testnet)];
    
    // Determine which chains to show based on view
    if (currentView === "mainnets") {
      chains = [...properMainnets];
    } else if (currentView === "testnets") {
      chains = [...properTestnets];
    } else {
      // "all" view
      chains = [...properMainnets, ...(showTestnets ? properTestnets : [])];
    }
    
    // Apply search filter
    if (query) {
      const lowerQuery = query.toLowerCase();
      chains = chains.filter(
        chain =>
          chain.name.toLowerCase().includes(lowerQuery) ||
          chain.shortName.toLowerCase().includes(lowerQuery) ||
          chain.currencySymbol.toLowerCase().includes(lowerQuery) ||
          chain.id.toString().includes(lowerQuery)
      );
    }
    
    setFilteredChains(chains);
  }

  // Handle chain selection
  const handleChainSelect = (chainId: string) => {
    onSelectChain(parseInt(chainId));
  };

  // Extract Dogecoin chains for special display
  const dogecoinChains = filteredChains.filter(chain => 
    chain.type === ChainType.DOGECOIN ||
    chain.name.toLowerCase().includes("doge") || 
    chain.currencySymbol.toLowerCase().includes("doge")
  );
  
  // Get non-Dogecoin chains
  const otherChains = filteredChains.filter(chain => 
    !(chain.type === ChainType.DOGECOIN ||
      chain.name.toLowerCase().includes("doge") || 
      chain.currencySymbol.toLowerCase().includes("doge"))
  );

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="relative">
        <Input
          type="text"
          placeholder="Search chains..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pr-10"
        />
        <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
      </div>
      
      <Tabs defaultValue="all" value={view} onValueChange={(v) => setView(v as any)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all">All Chains</TabsTrigger>
          <TabsTrigger value="mainnets">Mainnets</TabsTrigger>
          <TabsTrigger value="testnets" disabled={!showTestnets}>Testnets</TabsTrigger>
        </TabsList>
      </Tabs>
      
      {/* Dogecoin Section - Show if we have any Dogecoin chains */}
      {dogecoinChains.length > 0 && (
        <div className="mb-2">
          <div className="rounded-md bg-amber-100 dark:bg-amber-900/20 p-3 border border-amber-300 dark:border-amber-800">
            <h3 className="font-medium text-amber-800 dark:text-amber-300 flex items-center mb-2">
              <Badge className="bg-amber-500 text-white mr-2">DOGE</Badge>
              Dogecoin Networks
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {dogecoinChains.map(chain => (
                <Button 
                  key={chain.id}
                  variant={chain.id === selectedChainId ? "default" : "outline"} 
                  className="justify-between"
                  onClick={() => onSelectChain(chain.id)}
                >
                  <span>{chain.name}</span>
                  {chain.testnet && (
                    <Badge variant="outline" className="ml-2 bg-yellow-100 text-yellow-800">
                      Testnet
                    </Badge>
                  )}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {isLoading ? (
        <div className="flex justify-center py-4">Loading chains...</div>
      ) : (
        <div className="relative">
          <Select onValueChange={handleChainSelect} value={selectedChainId?.toString()}>
            <SelectTrigger>
              <SelectValue placeholder="Select a blockchain network">
                {selectedChain ? (
                  <div className="flex items-center gap-2">
                    <span>{selectedChain.name}</span>
                    {selectedChain.testnet && (
                      <Badge variant="outline" className="ml-2 bg-yellow-100 text-yellow-800">
                        Testnet
                      </Badge>
                    )}
                  </div>
                ) : (
                  "Select a blockchain network"
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {filteredChains.length > 0 ? (
                filteredChains.map((chain) => (
                  <SelectItem key={chain.id} value={chain.id.toString()}>
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center">
                        <span>{chain.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({chain.currencySymbol})
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {(chain.type === ChainType.DOGECOIN || 
                          chain.name.toLowerCase().includes("doge") || 
                          chain.currencySymbol.toLowerCase().includes("doge")) && (
                          <Badge className="bg-amber-500 text-white">
                            DOGE
                          </Badge>
                        )}
                        {chain.testnet && (
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                            Testnet
                          </Badge>
                        )}
                      </div>
                    </div>
                  </SelectItem>
                ))
              ) : (
                <div className="py-2 text-center text-muted-foreground">
                  No chains found matching "{searchQuery}"
                </div>
              )}
            </SelectContent>
          </Select>
        </div>
      )}
      
      {selectedChain && (
        <div className="mt-2">
          <div className="rounded-md bg-muted p-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="font-medium">Chain ID:</div>
              <div>{selectedChain.id}</div>
              
              <div className="font-medium">Currency:</div>
              <div>{selectedChain.currencyName} ({selectedChain.currencySymbol})</div>
              
              <div className="font-medium">Type:</div>
              <div className="capitalize">{selectedChain.type}</div>
              
              <div className="font-medium">Testnet:</div>
              <div>{selectedChain.testnet ? "Yes" : "No"}</div>
            </div>
            
            <div className="mt-3">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full"
                onClick={() => window.open(selectedChain.explorerUrl, '_blank')}
              >
                Open Block Explorer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}