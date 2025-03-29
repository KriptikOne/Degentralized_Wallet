import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Share2, Copy, QrCode, ArrowLeft, ExternalLink, User } from "lucide-react";
import { 
  Github, Instagram, Link as LinkIcon, Mail, 
  MessageSquare, Video, X as XIcon, Send, FileText, Linkedin
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UserProfile {
  username: string;
  email?: string;
  profilePicture?: string | null;
  bio?: string;
  walletAddress?: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
    instagram?: string;
    website?: string; // Primary website
    websites?: string[]; // Additional websites
    discord?: string;
    telegram?: string;
    email?: string;
    tiktok?: string;
    reddit?: string;
    linkedin?: string;
  };
}

export default function ViewProfile() {
  const [, navigate] = useLocation();
  const [profile, setProfile] = useState<UserProfile>({
    username: "",
    email: "",
    profilePicture: null,
    bio: "",
    walletAddress: "",
    socialLinks: {}
  });
  const { toast } = useToast();
  const [qrValue, setQrValue] = useState("");
  
  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(part => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };
  
  // Load profile data on component mount
  useEffect(() => {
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
          socialLinks: user.socialLinks || {}
        });
        
        // Generate QR code data
        // Create a JSON object with user's profile information
        const qrData = {
          name: user.username,
          walletAddress: user.walletAddress,
          email: user.email,
          social: user.socialLinks || {}
        };
        
        // Convert to JSON string for QR code
        setQrValue(`dogecoin:${user.walletAddress}?data=${encodeURIComponent(JSON.stringify(qrData))}`);
        
      } catch (e) {
        console.error("Error parsing user profile:", e);
        toast({
          title: "Error loading profile",
          description: "Unable to load your profile information",
          variant: "destructive",
        });
      }
    } else {
      // No profile found
      toast({
        title: "Profile not found",
        description: "Please create a profile first",
        variant: "destructive",
      });
      navigate("/settings/profile");
    }
  }, [navigate, toast]);
  
  // Handle copy to clipboard
  const handleCopy = (text: string, description: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copied!",
        description,
      });
    }).catch(err => {
      console.error("Could not copy text: ", err);
      toast({
        title: "Copy failed",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    });
  };
  
  // Handle share
  const handleShare = () => {
    // Create shareable data with all profile information
    const shareData = {
      title: `${profile.username}'s DogeWallet Profile`,
      text: `Check out ${profile.username}'s DogeWallet profile!\nDogecoin Address: ${profile.walletAddress}`,
      url: `dogecoin:${profile.walletAddress}`
    };
    
    if (navigator.share) {
      navigator.share(shareData).catch(err => {
        console.error("Could not share: ", err);
        toast({
          title: "Share failed",
          description: "Could not share your profile",
          variant: "destructive",
        });
      });
    } else {
      toast({
        title: "Share not supported",
        description: "Your browser doesn't support sharing",
        variant: "destructive",
      });
    }
  };
  
  // Format social link for display or use
  const formatSocialLink = (type: string, username: string) => {
    switch (type) {
      case 'twitter':
        return `https://x.com/${username.replace('@', '')}`;
      case 'github':
        return `https://github.com/${username.replace('@', '')}`;
      case 'instagram':
        return `https://instagram.com/${username.replace('@', '')}`;
      case 'telegram':
        return `https://t.me/${username.replace('@', '')}`;
      case 'discord':
        return username; // Discord usernames can't be direct-linked
      case 'reddit':
        return `https://reddit.com/u/${username.replace('u/', '')}`;
      case 'tiktok':
        return `https://tiktok.com/@${username.replace('@', '')}`;
      case 'linkedin':
        return username.includes('linkedin.com') 
          ? username 
          : `https://linkedin.com/in/${username}`;
      case 'email':
        return `mailto:${username}`;
      default:
        return username;
    }
  };
  
  // Open social link
  const openSocialLink = (type: string, username: string) => {
    if (!username) return;
    
    // Special case for Discord which can't be direct-linked
    if (type === 'discord') {
      handleCopy(username, "Discord username copied to clipboard");
      return;
    }
    
    // Email requires mailto:
    if (type === 'email') {
      window.open(`mailto:${username}`, '_blank');
      return;
    }
    
    // Open the formatted URL
    const url = formatSocialLink(type, username);
    window.open(url, '_blank');
  };
  
  // Render website link
  const renderWebsite = (url: string, index?: number) => {
    // Make sure URL has a protocol
    const formattedUrl = url.startsWith('http') ? url : `https://${url}`;
    const displayUrl = url.replace(/(^\w+:|^)\/\//, '').replace(/\/$/, '');
    
    return (
      <div 
        key={index} 
        className="flex items-center justify-between p-2 rounded-md bg-muted/50 hover:bg-muted"
        onClick={() => window.open(formattedUrl, '_blank')}
      >
        <span className="text-sm font-medium truncate mr-2">{displayUrl}</span>
        <ExternalLink className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
      </div>
    );
  };
  
  // Generate QR Code component (using SVG for universal compatibility)
  const QRCode = ({ value }: { value: string }) => {
    // For a real implementation, use a library like qrcode.react or qrcode-generator
    // Here's a simple placeholder that would be replaced with actual QR code
    return (
      <div className="w-full aspect-square bg-white flex items-center justify-center rounded-md border">
        <QrCode className="h-32 w-32 text-primary" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs text-center text-muted-foreground">
            QR Code contains:
            <br />
            Profile and Wallet Info
          </span>
        </div>
      </div>
    );
  };
  
  return (
    <div className="container max-w-md mx-auto py-4 px-4">
      <div className="flex items-center mb-4">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => navigate("/")}
          className="mr-2"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Profile</h1>
      </div>
      
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col items-center text-center">
            <Avatar className="h-24 w-24 mb-4 border-2 border-primary/20">
              {profile.profilePicture ? (
                <AvatarImage src={profile.profilePicture} alt={profile.username} />
              ) : (
                <AvatarFallback className="text-2xl">
                  {getInitials(profile.username)}
                </AvatarFallback>
              )}
            </Avatar>
            
            <CardTitle className="text-xl mb-1">{profile.username}</CardTitle>
            
            {profile.walletAddress && (
              <div className="font-mono text-xs text-muted-foreground mb-2 flex items-center">
                {profile.walletAddress.substring(0, 6)}...{profile.walletAddress.substring(profile.walletAddress.length - 4)}
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6 ml-1" 
                  onClick={() => handleCopy(profile.walletAddress || "", "Wallet address copied")}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            )}
            
            {profile.bio && (
              <CardDescription className="mt-2 text-balance">{profile.bio}</CardDescription>
            )}
          </div>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="info" className="w-full">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="info">Info</TabsTrigger>
              <TabsTrigger value="social">Social</TabsTrigger>
              <TabsTrigger value="qr">QR Code</TabsTrigger>
            </TabsList>
            
            <TabsContent value="info" className="space-y-4">
              {profile.email && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Email</label>
                  <div className="p-2 rounded-md bg-muted/50">
                    {profile.email}
                  </div>
                </div>
              )}
              
              {profile.walletAddress && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Dogecoin Address</label>
                  <div className="p-2 rounded-md bg-muted/50 font-mono text-sm flex justify-between items-center">
                    <div className="truncate mr-2">{profile.walletAddress}</div>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="h-8 w-8"
                      onClick={() => handleCopy(profile.walletAddress || "", "Wallet address copied")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              
              {profile.socialLinks?.website && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Website</label>
                  {renderWebsite(profile.socialLinks.website)}
                </div>
              )}
              
              {profile.socialLinks?.websites && profile.socialLinks.websites.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Additional Websites</label>
                  <div className="space-y-2">
                    {profile.socialLinks.websites.map((site, i) => renderWebsite(site, i))}
                  </div>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="social" className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {profile.socialLinks?.twitter && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('twitter', profile.socialLinks?.twitter || "")}
                  >
                    <XIcon className="h-4 w-4 mr-3 text-gray-800" />
                    <span className="text-sm truncate">@{profile.socialLinks.twitter}</span>
                  </div>
                )}
                
                {profile.socialLinks?.discord && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('discord', profile.socialLinks?.discord || "")}
                  >
                    <MessageSquare className="h-4 w-4 mr-3 text-indigo-500" />
                    <span className="text-sm truncate">{profile.socialLinks.discord}</span>
                  </div>
                )}
                
                {profile.socialLinks?.telegram && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('telegram', profile.socialLinks?.telegram || "")}
                  >
                    <Send className="h-4 w-4 mr-3 text-blue-500" />
                    <span className="text-sm truncate">@{profile.socialLinks.telegram}</span>
                  </div>
                )}
                
                {profile.socialLinks?.github && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('github', profile.socialLinks?.github || "")}
                  >
                    <Github className="h-4 w-4 mr-3" />
                    <span className="text-sm truncate">@{profile.socialLinks.github}</span>
                  </div>
                )}
                
                {profile.socialLinks?.tiktok && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('tiktok', profile.socialLinks?.tiktok || "")}
                  >
                    <Video className="h-4 w-4 mr-3 text-black" />
                    <span className="text-sm truncate">@{profile.socialLinks.tiktok}</span>
                  </div>
                )}
                
                {profile.socialLinks?.instagram && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('instagram', profile.socialLinks?.instagram || "")}
                  >
                    <Instagram className="h-4 w-4 mr-3 text-pink-500" />
                    <span className="text-sm truncate">@{profile.socialLinks.instagram}</span>
                  </div>
                )}
                
                {profile.socialLinks?.reddit && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('reddit', profile.socialLinks?.reddit || "")}
                  >
                    <FileText className="h-4 w-4 mr-3 text-orange-500" />
                    <span className="text-sm truncate">u/{profile.socialLinks.reddit}</span>
                  </div>
                )}
                
                {profile.socialLinks?.linkedin && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('linkedin', profile.socialLinks?.linkedin || "")}
                  >
                    <Linkedin className="h-4 w-4 mr-3 text-blue-600" />
                    <span className="text-sm truncate">{profile.socialLinks.linkedin}</span>
                  </div>
                )}
                
                {profile.socialLinks?.email && (
                  <div 
                    className="flex items-center p-3 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                    onClick={() => openSocialLink('email', profile.socialLinks?.email || "")}
                  >
                    <Mail className="h-4 w-4 mr-3 text-red-500" />
                    <span className="text-sm truncate">{profile.socialLinks.email}</span>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="qr" className="space-y-4">
              <div className="flex flex-col items-center text-center space-y-3">
                <p className="text-sm text-muted-foreground mb-2">
                  Scan this QR code to add {profile.username} to your contacts and view their complete profile.
                </p>
                
                <div className="w-full max-w-[240px] mx-auto relative">
                  <QRCode value={qrValue} />
                </div>
                
                <p className="text-xs text-muted-foreground mt-2">
                  The QR code contains your wallet address and profile information.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={() => navigate("/")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          
          <Button onClick={handleShare}>
            <Share2 className="mr-2 h-4 w-4" />
            Share Profile
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}