import React from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserProfileSettings } from "@/components/UserProfileSettings";
import { PasswordProtectionSettings } from "@/components/PasswordProtectionSettings";
import { User, Shield, ChevronLeft } from "lucide-react";

export default function SettingsProfilePage() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = React.useState("profile");

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="ghost"
          size="sm"
          className="flex items-center gap-1"
          onClick={() => navigate("/settings")}
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Settings
        </Button>
        <h1 className="text-2xl font-bold">Profile Settings</h1>
        <div className="w-[100px]" />
      </div>

      <Tabs 
        value={activeTab} 
        onValueChange={setActiveTab}
        className="w-full"
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="w-full sm:w-64 space-y-4">
            <div className="border rounded-lg p-2">
              <TabsList className="grid grid-cols-2 sm:grid-cols-1 w-full h-auto">
                <TabsTrigger 
                  value="profile" 
                  className="flex items-center justify-start gap-2 py-2 px-3"
                >
                  <User className="h-4 w-4" />
                  <span>Profile</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="security" 
                  className="flex items-center justify-start gap-2 py-2 px-3"
                >
                  <Shield className="h-4 w-4" />
                  <span>Security</span>
                </TabsTrigger>
              </TabsList>
            </div>
            
            <div className="hidden sm:block text-sm text-muted-foreground">
              <div className="p-3 space-y-2">
                <h3 className="font-medium">
                  {activeTab === "profile" ? "About Profile Settings" : "About Security Settings"}
                </h3>
                <p>
                  {activeTab === "profile" 
                    ? "Manage your personal information, wallet addresses, and social links."
                    : "Configure password protection, PIN, and auto-lock features for your wallet."}
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex-1">
            <TabsContent value="profile" className="mt-0">
              <UserProfileSettings />
            </TabsContent>
            
            <TabsContent value="security" className="mt-0">
              <PasswordProtectionSettings />
            </TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}