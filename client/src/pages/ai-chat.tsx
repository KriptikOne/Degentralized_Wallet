import { useState, useEffect } from "react";
import { DogeGuide } from "@/components/DogeGuide";
import { useLocation } from "wouter";
import { Bot, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AISettings } from "@/lib/ai-service";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";

export default function AIChat() {
  const [, navigate] = useLocation();
  const [showGuide, setShowGuide] = useState(true);
  const [guideOpen, setGuideOpen] = useState(true);
  const [aiSettings, setAiSettings] = useState<AISettings | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>(['public']);
  const [currentModel, setCurrentModel] = useState<string>('public');

  // Load AI settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("doge_settings");
    if (savedSettings) {
      const parsedSettings = JSON.parse(savedSettings);
      setAiSettings(parsedSettings);
      
      // Set current model
      setCurrentModel(parsedSettings.currentModel || parsedSettings.preferredAIProvider);
      
      // Check available models (those with API keys configured)
      const models: string[] = ['public']; // Public model is always available
      if (parsedSettings.apiKeys) {
        if (parsedSettings.apiKeys.openai) models.push('openai');
        if (parsedSettings.apiKeys.anthropic) models.push('anthropic');
        if (parsedSettings.apiKeys.claude) models.push('claude');
        if (parsedSettings.apiKeys.gemini) models.push('gemini');
        if (parsedSettings.apiKeys.grok) models.push('grok');
        if (parsedSettings.apiKeys.perplexity) models.push('perplexity');
        if (parsedSettings.apiKeys.mistral) models.push('mistral');
        if (parsedSettings.apiKeys.replit) models.push('replit');
        if (parsedSettings.apiKeys.custom && parsedSettings.apiKeys.customEndpoint) models.push('custom');
      }
      setAvailableModels(models);
    }
    
    // Set up listener for settings changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "doge_settings") {
        const newSettings = localStorage.getItem("doge_settings");
        if (newSettings) {
          const parsedSettings = JSON.parse(newSettings);
          setAiSettings(parsedSettings);
          setCurrentModel(parsedSettings.currentModel || parsedSettings.preferredAIProvider);
        }
      }
    };
    
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Redirect back to home if the guide is closed
  useEffect(() => {
    if (!showGuide) {
      navigate('/');
    }
  }, [showGuide, navigate]);
  
  // Function to change the model
  const changeModel = (model: string) => {
    if (aiSettings) {
      const updatedSettings = {
        ...aiSettings,
        currentModel: model
      };
      localStorage.setItem("doge_settings", JSON.stringify(updatedSettings));
      setCurrentModel(model);
    }
  };
  
  // Helper function to get user-friendly model name
  const getModelDisplayName = (model: string): string => {
    switch (model) {
      case 'public': return 'Default Public Model';
      case 'openai': return 'OpenAI';
      case 'anthropic': return 'Anthropic';
      case 'claude': return 'Claude';
      case 'gemini': return 'Gemini';
      case 'grok': return 'Grok AI';
      case 'perplexity': return 'Perplexity';
      case 'mistral': return 'Mistral AI';
      case 'replit': return 'Replit AI';
      case 'custom': return 'Custom Model';
      default: return model;
    }
  };

  return (
    <div className="container mx-auto max-w-6xl py-6 px-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <DogeGuide 
            open={guideOpen} 
            onOpenChange={setGuideOpen} 
            setShowGuide={setShowGuide} 
            initialGreeting="Much hello! I'm DogeSeekAI. How can I help with your Degentralized Wallet, Dunes, or DRC-20 tokens today? Wow!"
          />
        </div>
        
        <div className="md:col-span-1">
          <Card className="bg-[#F5DEB3]/30 dark:bg-[#322000]/30 border-amber-300 dark:border-amber-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-900 dark:text-amber-300">
                <Bot className="h-5 w-5" />
                DogeSeekAI Settings
              </CardTitle>
              <CardDescription className="text-amber-700 dark:text-amber-500">
                Configure AI model preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2 text-amber-900 dark:text-amber-300">Current AI Mode</p>
                  <div className="flex items-center gap-2 text-sm bg-amber-100 dark:bg-amber-900/30 p-2 rounded-md text-amber-800 dark:text-amber-400">
                    {!aiSettings || aiSettings.aiMode !== "enhanced" ? (
                      <span>Local Mode (Limited)</span>
                    ) : (
                      <span>Enhanced Mode with Web Access</span>
                    )}
                  </div>
                </div>
                
                {aiSettings && aiSettings.aiMode === "enhanced" && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium mb-1 text-amber-900 dark:text-amber-300">Active AI Model</p>
                    <Select 
                      value={currentModel}
                      onValueChange={changeModel}
                      disabled={availableModels.length <= 1}
                    >
                      <SelectTrigger className="bg-amber-100/70 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 focus:ring-amber-500">
                        <SelectValue placeholder="Select AI Model" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#F8EED8] dark:bg-[#483000] border-amber-300 dark:border-amber-700">
                        {availableModels.map(model => (
                          <SelectItem key={model} value={model}>
                            {getModelDisplayName(model)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {availableModels.length <= 1 && (
                      <p className="text-xs text-amber-700 dark:text-amber-500">
                        No additional models available. Configure API keys in settings to enable more models.
                      </p>
                    )}
                  </div>
                )}
                
                <Button 
                  onClick={() => navigate('/settings')}
                  variant="outline"
                  className="w-full mt-2 border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-200/30 dark:hover:bg-amber-800/30"
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Advanced AI Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}