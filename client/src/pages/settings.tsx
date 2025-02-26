import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HelpCircle, Settings as SettingsIcon, Server } from "lucide-react";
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

interface APIKeys {
  openai?: string;
  grok?: string;
  replit?: string;
}

interface Settings {
  preferredAIProvider: string;
  apiKeys: APIKeys;
}

const DEFAULT_SETTINGS: Settings = {
  preferredAIProvider: "public",
  apiKeys: {}
};

export default function Settings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const savedSettings = localStorage.getItem("doge_settings");
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem("doge_settings", JSON.stringify(settings));
    // Simulate a storage event to update other components
    window.dispatchEvent(new StorageEvent("storage", {
      key: "doge_settings",
      newValue: JSON.stringify(settings)
    }));
  };

  const handleApiKeyChange = (provider: keyof APIKeys, value: string) => {
    setSettings(prev => ({
      ...prev,
      apiKeys: {
        ...prev.apiKeys,
        [provider]: value
      }
    }));
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>AI Assistant Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Preferred AI Provider</Label>
            <Select 
              value={settings.preferredAIProvider}
              onValueChange={(value) => setSettings(prev => ({ ...prev, preferredAIProvider: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select AI provider" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="public">Public API (Default)</SelectItem>
                <SelectItem value="openai">OpenAI</SelectItem>
                <SelectItem value="grok">Grok</SelectItem>
                <SelectItem value="replit">Replit</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>OpenAI API Key</Label>
              <Input
                type="password"
                value={settings.apiKeys.openai || ""}
                onChange={(e) => handleApiKeyChange("openai", e.target.value)}
                placeholder="sk-..."
                disabled={settings.preferredAIProvider === "public"}
              />
            </div>

            <div className="space-y-2">
              <Label>Grok API Key</Label>
              <Input
                type="password"
                value={settings.apiKeys.grok || ""}
                onChange={(e) => handleApiKeyChange("grok", e.target.value)}
                placeholder="grok-..."
                disabled={settings.preferredAIProvider === "public"}
              />
            </div>

            <div className="space-y-2">
              <Label>Replit API Key</Label>
              <Input
                type="password"
                value={settings.apiKeys.replit || ""}
                onChange={(e) => handleApiKeyChange("replit", e.target.value)}
                placeholder="replit-..."
                disabled={settings.preferredAIProvider === "public"}
              />
            </div>
          </div>

          <Button onClick={handleSaveSettings} className="w-full">
            Save Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
