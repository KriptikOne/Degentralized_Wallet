import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Bot, Send } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Settings {
  preferredAIProvider: string;
  apiKeys: {
    openai?: string;
    grok?: string;
    replit?: string;
  };
}

const DEFAULT_SETTINGS: Settings = {
  preferredAIProvider: "public",
  apiKeys: {}
};

export default function AIChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi! I'm DogeSeekAI, your friendly Dogecoin wallet assistant. How can I help you today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const savedSettings = localStorage.getItem("doge_settings");
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      let response;
      const provider = settings.preferredAIProvider;
      const apiKey = settings.apiKeys[provider as keyof typeof settings.apiKeys];

      // TODO: Implement actual API calls based on the selected provider
      // For now, simulate different responses based on provider
      switch (provider) {
        case "openai":
          if (!apiKey) throw new Error("OpenAI API key not configured");
          // TODO: Implement OpenAI API call
          break;
        case "grok":
          if (!apiKey) throw new Error("Grok API key not configured");
          // TODO: Implement Grok API call
          break;
        case "replit":
          if (!apiKey) throw new Error("Replit API key not configured");
          // TODO: Implement Replit API call
          break;
        default:
          // Use public API (mock for now)
          await new Promise(resolve => setTimeout(resolve, 1000));
          response = "I'm using the public API. For more advanced features, please configure an API key in settings.";
      }

      const aiResponse: Message = {
        role: "assistant",
        content: response || "I'm still learning how to help with Dogecoin wallet questions. Please check back soon!",
      };
      setMessages((prev) => [...prev, aiResponse]);
    } catch (error) {
      console.error("Error getting AI response:", error);
      const errorMessage: Message = {
        role: "assistant",
        content: `Error: ${error instanceof Error ? error.message : "Failed to get response"}`,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <Card className="flex-1 flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary" />
            DogeSeekAI Assistant
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({settings.preferredAIProvider} provider)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-4">
              {messages.map((message, i) => (
                <div
                  key={i}
                  className={`flex ${
                    message.role === "assistant" ? "justify-start" : "justify-end"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === "assistant"
                        ? "bg-muted"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-lg p-3 bg-muted">
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 animate-bounce" />
                      Thinking...
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything about your Dogecoin wallet..."
              disabled={isLoading}
            />
            <Button type="submit" disabled={isLoading}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}