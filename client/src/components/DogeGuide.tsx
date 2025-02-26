import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, Send, PawPrint, HelpCircle, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { findBestResponse } from "@/lib/doge-guide-responses";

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
  initialGreeting = "Much hello! I'm your Dogecoin Guide. Very happy to help with wallet, Dunes, and DRC-20 tokens. What can I answer for you today?", 
  open, 
  onOpenChange,
  setShowGuide
}: DogeGuideProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [thinking, setThinking] = useState(false);
  const { toast } = useToast();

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

  // Function to handle user input
  const handleSendMessage = () => {
    if (!input.trim()) return;

    // Add user message
    const userMessage: Message = {
      content: input,
      sender: "user",
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setThinking(true);

    // Simulate AI response with dogeisms
    setTimeout(() => {
      const responses = [
        "Wow! Much question! For tokens, you need to connect your wallet first, then click 'Deploy DRC-20' button. So easy!",
        "Such transaction! Very blockchain! To send Dogecoins, use 'Send' button and enter recipient address. Wow!",
        "Many inscriptions! Doginals are like digital collectibles on Dogecoin blockchain. Very unique! Much value!",
        "Doge wisdom: Always double-check addresses before sending. Such important! Safety first!",
        "Much Dunes! Very tokens! To mint Dunes, click on 'Dunes' tab and use the mint form. So simple!",
        "Wallet security is important! Much private! Very protect! Never share seed phrase with anyone!",
        "Such fees! Network fees depend on blockchain congestion. Higher fee = faster transaction. Wow!",
        "DRC-20 tokens are like magic internet money on Dogecoin blockchain. Much innovative! Very future!",
        "To moon! Diamond paws! HODL your Dogecoins for long-term growth. Such strategy!"
      ];
      
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      
      const dogeMessage: Message = {
        content: randomResponse,
        sender: "doge",
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, dogeMessage]);
      setThinking(false);
    }, 1500);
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
      title: "Guide minimized",
      description: "Click the Doge icon in the corner to reopen",
      duration: 3000,
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-[#F5DEB3] dark:bg-[#322000] rounded-lg border-2 border-amber-400 dark:border-amber-700 max-h-[80vh]">
          <DialogHeader className="p-4 border-b border-amber-200 dark:border-amber-800 bg-[#E6C388]/60 dark:bg-[#3D2800]/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="bg-yellow-300 dark:bg-yellow-600 rounded-full p-1">
                  <PawPrint className="h-5 w-5 text-yellow-700 dark:text-yellow-200" />
                </div>
                <DialogTitle className="text-xl font-bold text-amber-900 dark:text-amber-300">
                  Doge Guide
                </DialogTitle>
              </div>
              <div className="flex space-x-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={minimizeGuide}
                  className="h-8 w-8 p-0 text-amber-700 dark:text-amber-400 hover:bg-amber-200/50 dark:hover:bg-amber-800/50"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <DialogDescription className="text-amber-700 dark:text-amber-400 text-sm">
              Ask me anything about Dogecoin, wallets, inscriptions, or tokens!
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[300px] p-4 overflow-y-auto">
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div 
                  key={index} 
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div 
                    className={`max-w-[80%] rounded-lg p-3 
                      ${message.sender === 'user' 
                        ? 'bg-amber-600/90 dark:bg-amber-700/90 text-white ml-12' 
                        : 'bg-[#F8EED8] dark:bg-[#483000] text-amber-900 dark:text-amber-200 mr-12'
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
                  <div className="max-w-[80%] rounded-lg p-3 bg-[#F8EED8] dark:bg-[#483000] text-amber-900 dark:text-amber-200 mr-12">
                    <div className="flex space-x-1">
                      <div className="animate-bounce">.</div>
                      <div className="animate-bounce delay-100">.</div>
                      <div className="animate-bounce delay-200">.</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-amber-200 dark:border-amber-800 bg-[#E6C388]/30 dark:bg-[#3D2800]/30">
            <div className="flex space-x-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Type your question here..."
                className="flex-1 bg-[#F8EED8] dark:bg-[#483000] border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 focus-visible:ring-amber-500"
              />
              <Button 
                onClick={handleSendMessage}
                className="bg-amber-500 hover:bg-amber-600 text-white"
                disabled={thinking || !input.trim()}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating action button when guide is minimized */}
      {!open && (
        <Button
          onClick={() => setShowGuide(true)}
          className="fixed bottom-20 right-4 rounded-full h-12 w-12 bg-amber-500 hover:bg-amber-600 text-white shadow-lg border-2 border-amber-400 p-0 flex items-center justify-center"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      )}
    </>
  );
}