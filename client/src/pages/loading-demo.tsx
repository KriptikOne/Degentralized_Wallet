import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { 
  DogeLoader, 
  DogeSpinner, 
  DogeBounce, 
  DogeThinking, 
  DogeDigging,
  DogeToMoon,
  DogePulse,
  type DogeLoadingType
} from '@/components/DogeLoader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowLeft, CopyIcon, InfoIcon, CheckIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function LoadingDemo() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [size, setSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [copied, setCopied] = useState<string | null>(null);
  
  // All loader types
  const loaderTypes: { type: DogeLoadingType; name: string; description: string }[] = [
    { 
      type: 'spinner', 
      name: 'Spinner', 
      description: 'A classic spinning Doge for general loading states'
    },
    {
      type: 'bounce',
      name: 'Bounce',
      description: 'Bouncy Doge animation for playful loading experiences'
    },
    {
      type: 'thinking',
      name: 'Thinking',
      description: 'Thoughtful Doge with bouncing dots for processing states'
    },
    {
      type: 'digging',
      name: 'Digging',
      description: 'Doge digging animation for data mining or searching operations'
    },
    {
      type: 'moon',
      name: 'To The Moon',
      description: 'Doge rocketing to the moon for price increases or success states'
    },
    {
      type: 'pulse',
      name: 'Pulse',
      description: 'Pulsing Doge for subtle loading indicators'
    }
  ];
  
  // Sample usage code
  const getUsageCode = (type: DogeLoadingType) => {
    const componentName = type.charAt(0).toUpperCase() + type.slice(1);
    const basicImport = `import { Doge${componentName} } from '@/components/DogeLoader';`;
    const basicUsage = `<Doge${componentName} size="${size}" text="Custom loading text" />`;
    
    return `${basicImport}\n\n${basicUsage}`;
  };
  
  // Copy code to clipboard
  const copyToClipboard = (code: string, type: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
      
      toast({
        title: "Code copied!",
        description: `${type} loader code copied to clipboard`,
      });
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center mb-6">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => navigate('/')}
          className="mr-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Button>
        <h1 className="text-2xl font-bold text-amber-600 dark:text-amber-400">Doge Loading Animations</h1>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-amber-700 dark:text-amber-300">Playful Loading Animations with Doge Expressions</CardTitle>
          <CardDescription>
            Engaging, on-brand loading indicators for your Dogecoin wallet application
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4 justify-center mb-6">
            <Button 
              variant={size === 'sm' ? 'default' : 'outline'} 
              onClick={() => setSize('sm')}
              size="sm"
            >
              Small
            </Button>
            <Button 
              variant={size === 'md' ? 'default' : 'outline'} 
              onClick={() => setSize('md')}
              size="sm"
            >
              Medium
            </Button>
            <Button 
              variant={size === 'lg' ? 'default' : 'outline'} 
              onClick={() => setSize('lg')}
              size="sm"
            >
              Large
            </Button>
            <Button 
              variant={size === 'xl' ? 'default' : 'outline'} 
              onClick={() => setSize('xl')}
              size="sm"
            >
              Extra Large
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loaderTypes.map((loader) => (
              <Card key={loader.type} className="overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{loader.name}</CardTitle>
                  <CardDescription className="text-xs">{loader.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center items-center h-36">
                  <DogeLoader type={loader.type} size={size} />
                </CardContent>
                <CardFooter className="flex justify-between pt-2 pb-2 bg-muted/40">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-xs h-8 px-2"
                    onClick={() => copyToClipboard(getUsageCode(loader.type), loader.name)}
                  >
                    {copied === loader.name ? (
                      <>
                        <CheckIcon className="h-3 w-3 mr-1" />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopyIcon className="h-3 w-3 mr-1" />
                        Copy Code
                      </>
                    )}
                  </Button>
                  <div className="text-xs text-muted-foreground">
                    Doge{loader.name}
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-amber-700 dark:text-amber-300">Loader Usage Examples</CardTitle>
          <CardDescription>
            Common scenarios where Doge loaders can enhance the user experience
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="transaction">
            <TabsList className="mb-4">
              <TabsTrigger value="transaction">Transaction</TabsTrigger>
              <TabsTrigger value="wallet">Wallet Loading</TabsTrigger>
              <TabsTrigger value="api">API Requests</TabsTrigger>
              <TabsTrigger value="mining">Mining</TabsTrigger>
            </TabsList>
            
            <TabsContent value="transaction" className="p-4 border rounded-md">
              <div className="flex flex-col items-center space-y-4">
                <DogeThinking size="lg" text="Much verify... Blockchain confirm..." />
                <div className="text-center max-w-md">
                  <h3 className="text-lg font-medium mb-2">Transaction Processing</h3>
                  <p className="text-muted-foreground text-sm">
                    The "Thinking" loader is perfect for transaction processing states,
                    showing users that their transaction is being verified on the blockchain.
                  </p>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="wallet" className="p-4 border rounded-md">
              <div className="flex flex-col items-center space-y-4">
                <DogeSpinner size="lg" text="Very sync... Wallet loading..." />
                <div className="text-center max-w-md">
                  <h3 className="text-lg font-medium mb-2">Wallet Synchronization</h3>
                  <p className="text-muted-foreground text-sm">
                    The "Spinner" loader works well when synchronizing wallet data,
                    indicating to users that their wallet information is being retrieved.
                  </p>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="api" className="p-4 border rounded-md">
              <div className="flex flex-col items-center space-y-4">
                <DogePulse size="lg" text="Much fetch... Data retrieve..." />
                <div className="text-center max-w-md">
                  <h3 className="text-lg font-medium mb-2">API Requests</h3>
                  <p className="text-muted-foreground text-sm">
                    The "Pulse" loader provides a subtle indication that the app
                    is fetching data from external APIs or services.
                  </p>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="mining" className="p-4 border rounded-md">
              <div className="flex flex-col items-center space-y-4">
                <DogeDigging size="lg" text="Such mine... Many blocks..." />
                <div className="text-center max-w-md">
                  <h3 className="text-lg font-medium mb-2">Mining Operations</h3>
                  <p className="text-muted-foreground text-sm">
                    The "Digging" animation is perfect for mining-related operations,
                    visually representing the process of digging for Dogecoin.
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      
      <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-100 dark:border-amber-900/50">
        <div className="flex items-start gap-3">
          <InfoIcon className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-amber-800 dark:text-amber-200">Implementation Tips</h3>
            <p className="text-xs text-amber-700/80 dark:text-amber-300/80 mt-1">
              For best results, place loaders in containers with fixed dimensions to prevent layout shifts.
              The loader component automatically adjusts to dark/light mode and includes playful Doge-speak
              phrases that rotate periodically for an engaging experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}