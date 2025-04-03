import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { CustomDialogContent } from "@/components/custom-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  X, Send, PawPrint, Search, BookOpen, Brain, Globe, Settings, 
  Bot, Sparkles, ChevronDown, ChevronUp, Database
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { findBestResponse } from "@/lib/doge-guide-responses";
import { findMostRelevantContent, formatDogeResponse } from "@/lib/vector-search";
import { simulateWebSearch } from "@/lib/web-search-simulation";
import { AISettings } from "@/lib/ai-service";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Message {
  content: string;
  sender: "user" | "doge";
  timestamp: Date;
}

interface DogeGuideProps {
  initialGreeting?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  setShowGuide: (show: boolean) => void;
}

export function DogeGuide({ 
  initialGreeting = "Much hello! I'm DogeSeekAI. Very happy to help with Degentralized Wallet, Dunes, and DRC-20 tokens. What can I answer for you today? Wow!", 
  open, 
  onOpenChange,
  setShowGuide
}: DogeGuideProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [thinking, setThinking] = useState(false);
  const [searchMode, setSearchMode] = useState<"keyword" | "vector" | "web">("keyword");
  const [aiSettings, setAISettings] = useState<AISettings | undefined>(undefined);
  const [currentModel, setCurrentModel] = useState<string | undefined>(undefined);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Load AI settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("doge_settings");
    if (savedSettings) {
      const parsedSettings = JSON.parse(savedSettings);
      setAISettings(parsedSettings);
      
      // Update current model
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
        if (parsedSettings.apiKeys.cryptoAgent) models.push('cryptoAgent');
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
          setAISettings(parsedSettings);
          
          // Update current model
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
            if (parsedSettings.apiKeys.cryptoAgent) models.push('cryptoAgent');
            if (parsedSettings.apiKeys.custom && parsedSettings.apiKeys.customEndpoint) models.push('custom');
          }
          setAvailableModels(models);
        }
      }
    };
    
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Initialize with a greeting
  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([
        {
          content: initialGreeting,
          sender: "doge",
          timestamp: new Date()
        }
      ]);
    }
  }, [open, initialGreeting, messages.length]);
  
  // Scroll to bottom of messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, thinking]);

  // Function to generate response based on current mode
  const generateResponse = (userInput: string): string => {
    // First check if this is a web search query (date, time, weather, etc.)
    const webSearchResponse = simulateWebSearch(userInput, aiSettings);
    if (webSearchResponse) {
      setSearchMode("web");
      return webSearchResponse;
    }
  
    // Then try keyword search for exact matches
    const keywordResponse = findBestResponse(userInput);
    
    // If keyword search gave a default response, try vector search
    if (keywordResponse.includes("Hmm, not sure about that one") || 
        keywordResponse.includes("Much curious!") || 
        keywordResponse.includes("Very how-to!") || 
        keywordResponse.includes("Such question!")) {
      
      // Try vector similarity search instead
      const vectorContent = findMostRelevantContent(userInput, 0.3);
      if (vectorContent) {
        setSearchMode("vector");
        return formatDogeResponse(vectorContent);
      }
    } else {
      setSearchMode("keyword");
    }
    
    return keywordResponse;
  };

  // Function to handle user input
  const handleSendMessage = () => {
    if (!input.trim()) return;

    // Add user message
    const userMessage: Message = {
      content: input,
      sender: "user",
      timestamp: new Date()
    };
    
    const userInput = input;
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setThinking(true);

    // Check if this is a query that requires web search or enhanced capabilities
    // and we have API settings configured
    const isWebSearchQuery = /search (the |)web|google|find online|look (up|for) online/i.test(userInput) ||
                            /what('s| is) (the |)weather|how('s| is) (the |)weather/i.test(userInput) ||
                            /(dogecoin|doge)( price| value| worth)/i.test(userInput);
    
    // Check if we have available models (even if not in enhanced mode)
    const hasMultipleModels = availableModels.length > 1; // "public" is always available so we need > 1
    
    // Check if we're in enhanced mode with API keys
    const isEnhancedMode = aiSettings && aiSettings.aiMode === "enhanced";
    
    // Log available models for debugging
    console.log("Available AI models:", availableModels);
      
    // If we have a current model selected, make sure to use it
    if (currentModel && aiSettings) {
      // Set the current model in the settings for this request
      aiSettings.currentModel = currentModel;
      
      // Always ensure enhanced mode is enabled when using the model switcher
      if (currentModel !== 'public' && aiSettings) {
        aiSettings.aiMode = "enhanced";
      }
    }

    // Use enhanced capabilities when:
    // 1. It's a web search query and we're in enhanced mode, OR
    // 2. We have multiple models available and we're in enhanced mode
    if ((isWebSearchQuery && isEnhancedMode) || (hasMultipleModels && isEnhancedMode)) {
      // Use the API service for enhanced capabilities
      import("@/lib/ai-service").then(({ getAIResponse }) => {
        getAIResponse(userInput, aiSettings!)
          .then(apiResponse => {
            const dogeMessage: Message = {
              content: apiResponse,
              sender: "doge",
              timestamp: new Date()
            };
            
            setMessages(prev => [...prev, dogeMessage]);
            setSearchMode("web");
            setThinking(false);
          })
          .catch(error => {
            console.error("AI API Error:", error);
            // Fall back to local response on error
            const fallbackResponse = generateResponse(userInput);
            const dogeMessage: Message = {
              content: fallbackResponse + "\n\n(Note: There was an error connecting to the AI service. This is a local fallback response.)",
              sender: "doge",
              timestamp: new Date()
            };
            
            setMessages(prev => [...prev, dogeMessage]);
            setThinking(false);
          });
      });
    } else {
      // Use local processing for standard queries
      setTimeout(() => {
        // Get response based on search mode
        const responseContent = generateResponse(userInput);
        
        const dogeMessage: Message = {
          content: responseContent,
          sender: "doge",
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, dogeMessage]);
        setThinking(false);
      }, Math.random() * 800 + 700); // Random delay between 700-1500ms for more natural feel
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const minimizeGuide = () => {
    onOpenChange(false);
    toast({
      title: "DogeSeekAI minimized",
      description: "Click the icon in the navigation bar to reopen",
      duration: 3000,
    });
  };
  
  // Function to switch between models
  const switchModel = (model: string) => {
    if (model === currentModel) return;
    
    // Only allow switching to models that are available (have API keys)
    if (!availableModels.includes(model)) {
      toast({
        title: "Model not available",
        description: `Please add an API key for ${model} in settings first.`,
        variant: "destructive"
      });
      return;
    }
    
    setCurrentModel(model);
    
    // Update AI settings with the temporary model selection
    if (aiSettings) {
      const updatedSettings = {
        ...aiSettings,
        currentModel: model
      };
      localStorage.setItem("doge_settings", JSON.stringify(updatedSettings));
      setAISettings(updatedSettings);
      
      toast({
        title: "Model switched",
        description: `Now using ${getModelDisplayName(model)}`,
        duration: 2000,
      });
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
      case 'cryptoAgent': return 'Crypto.com AI Agent';
      case 'custom': return 'Custom Model';
      default: return model;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <CustomDialogContent className="sm:max-w-md p-0 overflow-hidden bg-[#F5DEB3] dark:bg-[#322000] rounded-lg border-2 border-amber-400 dark:border-amber-700 max-h-[90vh] max-w-[95vw]">
        <DialogHeader className="p-4 border-b border-amber-200 dark:border-amber-800 bg-[#E6C388]/60 dark:bg-[#3D2800]/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="bg-yellow-300 dark:bg-yellow-600 rounded-full p-1">
                <PawPrint className="h-5 w-5 text-yellow-700 dark:text-yellow-200 doge-glow" />
              </div>
              <DialogTitle className="text-xl font-bold text-amber-900 dark:text-amber-300 stable-gold-glow">
                DogeSeekAI
              </DialogTitle>
              <div className="flex items-center space-x-2">
                {/* AI Model Selector - always visible when multiple models are available */}
                {availableModels.length > 1 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1 h-8 px-3 py-1 text-sm font-medium bg-amber-200/50 hover:bg-amber-200/70 dark:bg-amber-800/40 dark:hover:bg-amber-800/60 border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 shadow-sm doge-button-glow"
                      >
                        {/* Model icon based on current model */}
                        {currentModel === 'openai' && <Sparkles className="h-4 w-4 text-green-500" />}
                        {(currentModel === 'anthropic' || currentModel === 'claude') && <Brain className="h-4 w-4 text-purple-500" />}
                        {currentModel === 'gemini' && <Bot className="h-4 w-4 text-blue-500" />}
                        {currentModel === 'grok' && <Bot className="h-4 w-4 text-red-500" />}
                        {currentModel === 'replit' && <Bot className="h-4 w-4 text-orange-500" />}
                        {currentModel === 'mistral' && <Brain className="h-4 w-4 text-blue-400" />}
                        {currentModel === 'perplexity' && <Search className="h-4 w-4 text-indigo-500" />}
                        {currentModel === 'cryptoAgent' && <Database className="h-4 w-4 text-blue-600" />}
                        {currentModel === 'custom' && <Settings className="h-4 w-4 text-gray-500" />}
                        {currentModel === 'public' && <Globe className="h-4 w-4 text-amber-600" />}
                        
                        <span>{getModelDisplayName(currentModel || 'public')}</span>
                        <ChevronDown className="h-4 w-4 opacity-70 ml-1" />
                      </Button>
                    </DropdownMenuTrigger>
                
                    <DropdownMenuContent align="start" className="w-[180px] bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800">
                      {availableModels.map(model => (
                        <DropdownMenuItem
                          key={model}
                          className={`flex items-center gap-2 text-sm cursor-pointer ${currentModel === model ? 'bg-amber-200/50 dark:bg-amber-800/50 font-medium' : ''}`}
                          onClick={() => switchModel(model)}
                        >
                          {model === 'openai' && <Sparkles className="h-4 w-4 text-green-500" />}
                          {(model === 'anthropic' || model === 'claude') && <Brain className="h-4 w-4 text-purple-500" />}
                          {model === 'gemini' && <Bot className="h-4 w-4 text-blue-500" />}
                          {model === 'grok' && <Bot className="h-4 w-4 text-red-500" />}
                          {model === 'replit' && <Bot className="h-4 w-4 text-orange-500" />}
                          {model === 'mistral' && <Brain className="h-4 w-4 text-blue-400" />}
                          {model === 'perplexity' && <Search className="h-4 w-4 text-indigo-500" />}
                          {model === 'cryptoAgent' && <Database className="h-4 w-4 text-blue-600" />}
                          {model === 'custom' && <Settings className="h-4 w-4 text-gray-500" />}
                          {model === 'public' && <Globe className="h-4 w-4 text-amber-600" />}
                          
                          <span>{getModelDisplayName(model)}</span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={minimizeGuide}
              className="h-8 w-8 p-0 text-amber-700 dark:text-amber-400 hover:bg-amber-200/50 dark:hover:bg-amber-800/50 doge-button-glow"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription className="text-amber-700 dark:text-amber-400 text-sm stable-gold-glow">
            Ask me anything about Dogecoin, wallets, inscriptions, or tokens!
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[40vh] sm:h-[45vh] md:h-[50vh] p-4 overflow-y-auto">
          <div className="space-y-4">
            {messages.map((message, index) => (
              <div 
                key={index} 
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[90%] sm:max-w-[80%] rounded-lg p-3 
                    ${message.sender === 'user' 
                      ? 'bg-amber-600/90 dark:bg-amber-700/90 text-white ml-4 sm:ml-12' 
                      : 'bg-[#F8EED8] dark:bg-[#483000] text-amber-900 dark:text-amber-200 mr-4 sm:mr-12'
                    }
                  `}
                >
                  {message.content}
                  <div 
                    className={`text-xs mt-1 ${message.sender === 'user' 
                      ? 'text-amber-200/70 dark:text-amber-200/50' 
                      : 'text-amber-700/70 dark:text-amber-400/50'}`}
                  >
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex justify-start">
                <div className="max-w-[90%] sm:max-w-[80%] rounded-lg p-3 bg-[#F8EED8] dark:bg-[#483000] text-amber-900 dark:text-amber-200 mr-4 sm:mr-12">
                  <div className="flex space-x-1">
                    <div className="animate-bounce">.</div>
                    <div className="animate-bounce delay-100">.</div>
                    <div className="animate-bounce delay-200">.</div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-amber-200 dark:border-amber-800 bg-[#E6C388]/30 dark:bg-[#3D2800]/30">
          <div className="flex space-x-2">
            <div className="relative flex-1">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Type your question here..."
                className="w-full pr-8 bg-[#F8EED8] dark:bg-[#483000] border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 focus-visible:ring-amber-500"
              />
              {input.length > 0 && (
                <Search className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-amber-500 dark:text-amber-400" />
              )}
            </div>
            <Button 
              onClick={handleSendMessage}
              className="bg-amber-500 hover:bg-amber-600 text-white doge-button-glow"
              disabled={thinking || !input.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-2 text-xs text-center text-amber-700/70 dark:text-amber-400/70 flex items-center justify-center gap-1">
            {!aiSettings || aiSettings.aiMode !== "enhanced" ? (
              <>
                <span>DogeSeekAI running in Local Mode - configure in</span>
                <a href="/settings" className="text-amber-600 dark:text-amber-400 flex items-center hover:underline">
                  <Settings className="h-3 w-3 mr-0.5" />
                  <span>Settings</span>
                </a>
                <span>for web search!</span>
              </>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <span>
                  DogeSeekAI running in Enhanced Mode with 
                  {availableModels.length <= 1 
                    ? " default model" 
                    : " model switcher"
                  }
                </span>
                
                {availableModels.length > 1 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-6 px-2 py-0 text-xs inline-flex items-center gap-1 bg-amber-200/50 dark:bg-amber-800/30 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700 doge-button-glow"
                      >
                        {/* Model icon based on current model */}
                        {currentModel === 'openai' && <Sparkles className="h-3 w-3 text-green-500" />}
                        {(currentModel === 'anthropic' || currentModel === 'claude') && <Brain className="h-3 w-3 text-purple-500" />}
                        {currentModel === 'gemini' && <Bot className="h-3 w-3 text-blue-500" />}
                        {currentModel === 'grok' && <Bot className="h-3 w-3 text-red-500" />}
                        {currentModel === 'replit' && <Bot className="h-3 w-3 text-orange-500" />}
                        {currentModel === 'mistral' && <Brain className="h-3 w-3 text-blue-400" />}
                        {currentModel === 'perplexity' && <Search className="h-3 w-3 text-indigo-500" />}
                        {currentModel === 'cryptoAgent' && <Database className="h-3 w-3 text-blue-600" />}
                        {currentModel === 'custom' && <Settings className="h-3 w-3 text-gray-500" />}
                        {currentModel === 'public' && <Globe className="h-3 w-3 text-amber-600" />}
                        
                        <span>{getModelDisplayName(currentModel || 'public')}</span>
                        <ChevronDown className="h-3 w-3 opacity-70" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="center" className="bg-[#F8EED8] dark:bg-[#483000] border-amber-300 dark:border-amber-700">
                      {availableModels.map(model => (
                        <DropdownMenuItem 
                          key={model}
                          onClick={() => switchModel(model)}
                          className={`text-xs ${model === currentModel ? 'font-bold bg-amber-200/50 dark:bg-amber-800/50' : ''}`}
                        >
                          <div className="flex items-center gap-2">
                            {model === 'openai' && <Sparkles className="h-3 w-3 text-green-500" />}
                            {(model === 'anthropic' || model === 'claude') && <Brain className="h-3 w-3 text-purple-500" />}
                            {model === 'gemini' && <Bot className="h-3 w-3 text-blue-500" />}
                            {model === 'grok' && <Bot className="h-3 w-3 text-red-500" />}
                            {model === 'replit' && <Bot className="h-3 w-3 text-orange-500" />}
                            {model === 'mistral' && <Brain className="h-3 w-3 text-blue-400" />}
                            {model === 'perplexity' && <Search className="h-3 w-3 text-indigo-500" />}
                            {model === 'cryptoAgent' && <Database className="h-3 w-3 text-blue-600" />}
                            {model === 'custom' && <Settings className="h-3 w-3 text-gray-500" />}
                            {model === 'public' && <Globe className="h-3 w-3 text-amber-600" />}
                            
                            {getModelDisplayName(model)}
                          </div>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            )}
          </div>
        </div>
      </CustomDialogContent>
    </Dialog>
  );
}