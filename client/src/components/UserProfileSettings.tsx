import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { 
  Camera, User, Github, Instagram, Link as LinkIcon, Save, Mail, 
  MessageSquare, Video, X as XIcon, Send, FileText, Linkedin, Plus, Trash2
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface UserProfile {
  username: string;
  email?: string;
  profilePicture?: string | null;
  bio?: string;
  walletAddress?: string;
  socialLinks?: {
    x?: string; // New X/Twitter field name
    twitter?: string; // Legacy Twitter field
    github?: string;
    instagram?: string;
    website?: string; // Primary website
    websites?: string[]; // Additional websites for profile UI
    additionalWebsites?: string[]; // Additional websites for backend storage
    discord?: string;
    telegram?: string;
    email?: string;
    tiktok?: string;
    reddit?: string;
    linkedin?: string;
  };
}

export function UserProfileSettings() {
  const [newWebsite, setNewWebsite] = useState<string>("");
  const [profile, setProfile] = useState<UserProfile>({
    username: "",
    email: "",
    profilePicture: null,
    bio: "",
    socialLinks: {
      x: "",
      twitter: "",
      github: "",
      instagram: "",
      website: "",
      websites: [],
      additionalWebsites: [],
      discord: "",
      telegram: "",
      email: "",
      tiktok: "",
      reddit: "",
      linkedin: ""
    }
  });
  
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();
  
  // Load user profile from localStorage
  useEffect(() => {
    // Check if we're in test or demo mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    
    // Get the current user from localStorage
    const userJson = localStorage.getItem("doge_current_user");
    
    if (userJson) {
      try {
        const user = JSON.parse(userJson);
        setProfile({
          username: user.username || "",
          email: user.email || "",
          profilePicture: user.profilePicture || null,
          bio: user.bio || "",
          walletAddress: user.walletAddress || "",
          socialLinks: {
            x: user.socialLinks?.x || user.socialLinks?.twitter || "",
            twitter: user.socialLinks?.twitter || "",
            github: user.socialLinks?.github || "",
            instagram: user.socialLinks?.instagram || "",
            website: user.socialLinks?.website || "",
            websites: user.socialLinks?.websites || [],
            additionalWebsites: user.socialLinks?.additionalWebsites || [],
            discord: user.socialLinks?.discord || "",
            telegram: user.socialLinks?.telegram || "",
            email: user.socialLinks?.email || "",
            tiktok: user.socialLinks?.tiktok || "",
            reddit: user.socialLinks?.reddit || "",
            linkedin: user.socialLinks?.linkedin || ""
          }
        });
        
        if (user.profilePicture) {
          setAvatarPreview(user.profilePicture);
        }
      } catch (e) {
        console.error("Error parsing user profile:", e);
      }
    } else if (isTestMode || isDemoMode) {
      // Pre-fill with test user data in test/demo mode only
      const testProfile = {
        username: "DeezNuts",
        email: "deez@dogewallet.com",
        profilePicture: null,
        bio: "This is a test account for demonstration purposes. Password: DOGECOIN, PIN: 4269",
        walletAddress: "DG2YpkgqXXXXXXXXXXXXXXXXXXXXXXX",
        socialLinks: {
          x: "dogecoin",
          twitter: "dogecoin",
          github: "dogecoin",
          instagram: "dogecoinfoundation",
          website: "dogecoin.com",
          websites: ["dogeverse.dog", "doge.link"],
          additionalWebsites: ["doge-labs.com", "doggy.market"],
          discord: "dogecoin",
          telegram: "dogecoinfoundation",
          email: "contact@dogecoin.com",
          tiktok: "dogecoinfoundation",
          reddit: "dogecoin",
          linkedin: "dogecoincommunity"
        }
      };
      
      setProfile(testProfile);
      console.log("Pre-filled with test profile data in demo/test mode");
    } else {
      // In live mode with no profile yet, show empty form fields
      setProfile({
        username: "",
        email: "",
        profilePicture: null,
        bio: "",
        walletAddress: "",
        socialLinks: {
          x: "",
          twitter: "",
          github: "",
          instagram: "",
          website: "",
          websites: [],
          additionalWebsites: [],
          discord: "",
          telegram: "",
          email: "",
          tiktok: "",
          reddit: "",
          linkedin: ""
        }
      });
      console.log("Live mode - empty profile fields");
    }
  }, []);
  
  // Handle profile picture upload
  const handleProfilePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Convert file to data URL
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setAvatarPreview(dataUrl);
        setProfile({ ...profile, profilePicture: dataUrl });
      };
      reader.readAsDataURL(file);
    }
  };
  
  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Check if creating a new profile or updating existing one
      const existingUserJson = localStorage.getItem("doge_current_user");
      const isNewProfile = !existingUserJson || existingUserJson === "null";
      
      // Get current username for new profiles too
      const username = profile.username || localStorage.getItem("doge_username") || "User";
      
      // Create the updated user object
      const updatedUser = {
        ...(existingUserJson ? JSON.parse(existingUserJson) : {}),
        username,
        email: profile.email,
        profilePicture: profile.profilePicture,
        bio: profile.bio,
        walletAddress: profile.walletAddress,
        socialLinks: profile.socialLinks,
        createdAt: (existingUserJson && JSON.parse(existingUserJson).createdAt) || new Date().toISOString()
      };
      
      // Save the updated user profile
      localStorage.setItem("doge_current_user", JSON.stringify(updatedUser));
      
      // Ensure username is set in authentication storage
      localStorage.setItem("doge_username", username);
      
      // Get current security settings
      let securitySettings = null;
      const securitySettingsJson = localStorage.getItem("doge_security_settings");
      if (securitySettingsJson) {
        securitySettings = JSON.parse(securitySettingsJson);
      } else {
        // Set default security settings if none exist
        securitySettings = {
          passwordEnabled: false,
          pinEnabled: false,
          twoFactorEnabled: false
        };
        localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      }
      
      // Also update in users list to persist across sessions
      const users = JSON.parse(localStorage.getItem("doge_users") || "[]");
      const userIndex = users.findIndex((u: any) => u.username === username);
      
      if (userIndex !== -1) {
        users[userIndex] = {
          ...users[userIndex],
          email: profile.email,
          profilePicture: profile.profilePicture,
          bio: profile.bio,
          walletAddress: profile.walletAddress,
          socialLinks: profile.socialLinks
        };
      } else {
        // Add as new user to the users list
        users.push(updatedUser);
      }
      
      localStorage.setItem("doge_users", JSON.stringify(users));
      
      // Set profile creation completed flag
      localStorage.setItem("doge_profile_created", "true");
      
      // Also mark as logged in if it's a new profile
      if (isNewProfile) {
        localStorage.setItem("doge_logged_in", "true");
        
        // If security settings aren't configured yet, unlock temporarily
        if (!securitySettings.passwordEnabled && !securitySettings.pinEnabled) {
          localStorage.setItem("doge_security_unlocked", "true");
        }
        
        // Dispatch login event to notify other components
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: "doge_logged_in",
            newValue: "true",
          })
        );
        
        console.log("New profile created, marked as logged in");
      }
      
      // Dispatch storage event to notify other components about profile update
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "doge_current_user",
          newValue: JSON.stringify(updatedUser),
        })
      );
      
      toast({
        title: isNewProfile ? "Profile created" : "Profile updated",
        description: isNewProfile ? 
          "Your profile has been created. Next, set up your security settings." : 
          "Your profile has been updated successfully.",
      });
      
      setIsEditing(false);
    } catch (e) {
      console.error("Error updating user profile:", e);
      
      toast({
        title: "Update failed",
        description: "There was a problem updating your profile.",
        variant: "destructive",
      });
    }
  };
  
  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith("social-")) {
      const socialType = name.split("-")[1];
      setProfile({
        ...profile,
        socialLinks: {
          ...profile.socialLinks,
          [socialType]: value
        }
      });
    } else {
      setProfile({
        ...profile,
        [name]: value
      });
    }
  };
  
  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(part => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };
  
  // Handle adding an additional website
  const handleAddWebsite = () => {
    if (newWebsite && isEditing) {
      // Basic URL validation
      let url = newWebsite.trim();
      if (!/^https?:\/\//i.test(url)) {
        url = "https://" + url;
      }
      
      // Update profile
      const updatedWebsites = [...(profile.socialLinks?.websites || []), url];
      // Also update additionalWebsites for backend storage compatibility
      const updatedAdditionalWebsites = [...(profile.socialLinks?.additionalWebsites || []), url];
      
      setProfile({
        ...profile,
        socialLinks: {
          ...profile.socialLinks,
          websites: updatedWebsites,
          additionalWebsites: updatedAdditionalWebsites
        }
      });
      
      // Clear input
      setNewWebsite("");
    }
  };
  
  // Handle removing a website from the list
  const handleRemoveWebsite = (index: number) => {
    if (isEditing) {
      const updatedWebsites = [...(profile.socialLinks?.websites || [])];
      updatedWebsites.splice(index, 1);
      
      // Also update additionalWebsites for backend storage compatibility
      const updatedAdditionalWebsites = [...(profile.socialLinks?.additionalWebsites || [])];
      if (index < updatedAdditionalWebsites.length) {
        updatedAdditionalWebsites.splice(index, 1);
      }
      
      setProfile({
        ...profile,
        socialLinks: {
          ...profile.socialLinks,
          websites: updatedWebsites,
          additionalWebsites: updatedAdditionalWebsites
        }
      });
    }
  };
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            User Profile
          </CardTitle>
          <CardDescription>
            Manage your personal information and profile settings
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="social">Social Links</TabsTrigger>
            </TabsList>
            
            <TabsContent value="profile" className="space-y-6">
              <div className="flex flex-col items-center md:flex-row md:items-start gap-6">
                <div className="relative">
                  <Avatar className="h-24 w-24 border-2 border-primary/20">
                    {avatarPreview ? (
                      <AvatarImage src={avatarPreview} alt={profile.username} />
                    ) : (
                      <AvatarFallback className="text-2xl">
                        {getInitials(profile.username)}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  
                  {isEditing && (
                    <div className="absolute -bottom-2 -right-2">
                      <label htmlFor="profile-picture" className="cursor-pointer">
                        <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md">
                          <Camera className="h-4 w-4" />
                        </div>
                        <input
                          type="file"
                          id="profile-picture"
                          className="hidden"
                          accept="image/*"
                          onChange={handleProfilePictureChange}
                        />
                      </label>
                    </div>
                  )}
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-4 flex-1 w-full">
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      name="username"
                      value={profile.username}
                      onChange={handleInputChange}
                      readOnly={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed" : ""}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={profile.email || ""}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed" : ""}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="walletAddress">Dogecoin Address</Label>
                    <Input
                      id="walletAddress"
                      name="walletAddress"
                      value={profile.walletAddress || ""}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed font-mono text-sm" : "font-mono text-sm"}
                      placeholder="Your public DOGE address for receiving funds"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      name="bio"
                      value={profile.bio || ""}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed resize-none" : "resize-none"}
                      placeholder="Tell others about yourself"
                      rows={4}
                    />
                  </div>
                  
                  {isEditing ? (
                    <div className="flex justify-end gap-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsEditing(false)}
                        className="doge-button-glow"
                      >
                        Cancel
                      </Button>
                      <Button type="submit" className="doge-button-glow">
                        <Save className="mr-2 h-4 w-4 doge-glow" />
                        Save Changes
                      </Button>
                    </div>
                  ) : (
                    <Button 
                      type="button" 
                      onClick={() => setIsEditing(true)}
                      className="w-full doge-button-glow"
                    >
                      Edit Profile
                    </Button>
                  )}
                </form>
              </div>
            </TabsContent>
            
            <TabsContent value="social" className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="social-twitter" className="flex items-center gap-2">
                    <XIcon className="h-4 w-4 text-gray-800 doge-glow" />
                    X.com
                  </Label>
                  <div className="relative">
                    <Input
                      id="social-twitter"
                      name="social-twitter"
                      value={profile.socialLinks?.twitter || ""}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed pl-8" : "pl-8"}
                      placeholder="username"
                    />
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">@</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="social-discord" className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-indigo-500 doge-glow" />
                    Discord
                  </Label>
                  <div className="relative">
                    <Input
                      id="social-discord"
                      name="social-discord"
                      value={profile.socialLinks?.discord || ""}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed pl-8" : "pl-8"}
                      placeholder="username#0000"
                    />
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">@</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="social-telegram" className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-blue-500 doge-glow" />
                    Telegram
                  </Label>
                  <div className="relative">
                    <Input
                      id="social-telegram"
                      name="social-telegram"
                      value={profile.socialLinks?.telegram || ""}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed pl-8" : "pl-8"}
                      placeholder="username"
                    />
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">@</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="social-github" className="flex items-center gap-2">
                    <Github className="h-4 w-4 doge-glow" />
                    GitHub
                  </Label>
                  <div className="relative">
                    <Input
                      id="social-github"
                      name="social-github"
                      value={profile.socialLinks?.github || ""}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className={!isEditing ? "bg-muted cursor-not-allowed pl-8" : "pl-8"}
                      placeholder="username"
                    />
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">@</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="social-email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-red-500 doge-glow" />
                    Email (Contact)
                  </Label>
                  <Input
                    id="social-email"
                    name="social-email"
                    value={profile.socialLinks?.email || ""}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className={!isEditing ? "bg-muted cursor-not-allowed" : ""}
                    placeholder="contact@example.com"
                    type="email"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="social-website" className="flex items-center gap-2">
                    <LinkIcon className="h-4 w-4 text-green-500 doge-glow" />
                    Website
                  </Label>
                  <Input
                    id="social-website"
                    name="social-website"
                    value={profile.socialLinks?.website || ""}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className={!isEditing ? "bg-muted cursor-not-allowed" : ""}
                    placeholder="https://example.com"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="social-websites" className="flex items-center gap-2">
                    <LinkIcon className="h-4 w-4 text-purple-500 doge-glow" />
                    Additional Websites
                  </Label>
                  
                  {profile.socialLinks?.websites && profile.socialLinks.websites.length > 0 && (
                    <div className="space-y-2 mb-2">
                      {profile.socialLinks.websites.map((site, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <div className="flex-1 p-2 bg-muted rounded text-sm font-mono overflow-hidden text-ellipsis">
                            {site}
                          </div>
                          {isEditing && (
                            <Button 
                              type="button" 
                              size="icon" 
                              variant="ghost" 
                              className="h-8 w-8 text-red-500 hover:text-red-700 doge-button-glow"
                              onClick={() => handleRemoveWebsite(index)}
                            >
                              <Trash2 className="h-4 w-4 doge-glow" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="social-tiktok" className="flex items-center gap-2">
                      <Video className="h-4 w-4 text-black doge-glow" />
                      TikTok
                    </Label>
                    <div className="relative">
                      <Input
                        id="social-tiktok"
                        name="social-tiktok"
                        value={profile.socialLinks?.tiktok || ""}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className={!isEditing ? "bg-muted cursor-not-allowed pl-8" : "pl-8"}
                        placeholder="username"
                      />
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">@</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="social-instagram" className="flex items-center gap-2">
                      <Instagram className="h-4 w-4 text-pink-500 doge-glow" />
                      Instagram
                    </Label>
                    <div className="relative">
                      <Input
                        id="social-instagram"
                        name="social-instagram"
                        value={profile.socialLinks?.instagram || ""}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className={!isEditing ? "bg-muted cursor-not-allowed pl-8" : "pl-8"}
                        placeholder="username"
                      />
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">@</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="social-reddit" className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-orange-500 doge-glow" />
                      Reddit
                    </Label>
                    <div className="relative">
                      <Input
                        id="social-reddit"
                        name="social-reddit"
                        value={profile.socialLinks?.reddit || ""}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className={!isEditing ? "bg-muted cursor-not-allowed pl-8" : "pl-8"}
                        placeholder="username"
                      />
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">u/</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="social-linkedin" className="flex items-center gap-2">
                      <Linkedin className="h-4 w-4 text-blue-600 doge-glow" />
                      LinkedIn
                    </Label>
                    <div className="relative">
                      <Input
                        id="social-linkedin"
                        name="social-linkedin"
                        value={profile.socialLinks?.linkedin || ""}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className={!isEditing ? "bg-muted cursor-not-allowed" : ""}
                        placeholder="username or full LinkedIn URL"
                      />
                    </div>
                  </div>
                  
                  {isEditing && (
                    <div className="flex gap-2">
                      <Input
                        value={newWebsite}
                        onChange={(e) => setNewWebsite(e.target.value)}
                        placeholder="Enter website URL"
                        className="flex-1"
                      />
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={handleAddWebsite}
                        disabled={!newWebsite.trim()}
                        className="doge-button-glow"
                      >
                        <Plus className="h-4 w-4 mr-1 doge-glow" />
                        Add
                      </Button>
                    </div>
                  )}
                </div>
                
                {isEditing ? (
                  <div className="flex justify-end gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsEditing(false)}
                      className="doge-button-glow"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="doge-button-glow">
                      <Save className="mr-2 h-4 w-4 doge-glow" />
                      Save Changes
                    </Button>
                  </div>
                ) : (
                  <Button 
                    type="button" 
                    onClick={() => setIsEditing(true)}
                    className="w-full doge-button-glow"
                  >
                    Edit Social Links
                  </Button>
                )}
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}