import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { SiDogecoin } from "react-icons/si";
import { Eye, EyeOff, User, Key, LogIn, UserPlus } from "lucide-react";

interface LoginScreenProps {
  onLogin: () => void;
  initialTab?: "login" | "signup";
}

export function LoginScreen({ onLogin, initialTab = "login" }: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [signupUsername, setSignupUsername] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const { toast } = useToast();
  const [, navigate] = useLocation();

  // Handle login form submission
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setError("Please enter both username and password");
      return;
    }
    
    // Demo authentication logic - in a real app, this would check against the server
    const users = JSON.parse(localStorage.getItem("doge_users") || "[]");
    const user = users.find((u: any) => u.username === loginUsername);
    
    if (!user || user.password !== loginPassword) {
      setError("Invalid username or password");
      return;
    }
    
    // Clear error
    setError("");
    
    // Set current user
    localStorage.setItem("doge_current_user", JSON.stringify({
      username: user.username,
      email: user.email,
      profilePicture: user.profilePicture || null,
      bio: user.bio || "",
      socialLinks: user.socialLinks || {}
    }));
    
    // Mark as logged in
    localStorage.setItem("doge_logged_in", "true");
    
    // Dispatch storage event to notify other components
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "doge_logged_in",
        newValue: "true",
      })
    );
    
    // Show success message
    toast({
      title: "Login successful",
      description: `Welcome back, ${user.username}!`,
    });
    
    // Call the onLogin callback
    onLogin();
  };

  // Handle signup form submission
  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!signupUsername.trim() || !signupPassword.trim() || !confirmPassword.trim()) {
      setError("Please fill in all required fields");
      return;
    }
    
    if (signupPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    
    if (signupPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    
    // Check if username already exists
    const users = JSON.parse(localStorage.getItem("doge_users") || "[]");
    if (users.some((u: any) => u.username === signupUsername)) {
      setError("Username already exists");
      return;
    }
    
    // Create new user
    const newUser = {
      username: signupUsername,
      password: signupPassword,
      email: email,
      profilePicture: null,
      bio: "",
      socialLinks: {},
      createdAt: new Date().toISOString()
    };
    
    // Update users list
    users.push(newUser);
    localStorage.setItem("doge_users", JSON.stringify(users));
    
    // Set current user (without sensitive info)
    localStorage.setItem("doge_current_user", JSON.stringify({
      username: newUser.username,
      email: newUser.email,
      profilePicture: newUser.profilePicture,
      bio: newUser.bio,
      socialLinks: newUser.socialLinks
    }));
    
    // Mark as logged in
    localStorage.setItem("doge_logged_in", "true");
    
    // Dispatch storage event to notify other components
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "doge_logged_in",
        newValue: "true",
      })
    );
    
    // Clear error
    setError("");
    
    // Show success message
    toast({
      title: "Account created",
      description: `Welcome to DogeWallet, ${newUser.username}!`,
    });
    
    // Call the onLogin callback
    onLogin();
  };

  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex items-center justify-center">
            <img src="/generated-icon.png" alt="DogeWallet Logo" className="h-16 w-16" />
          </div>
          <CardTitle className="text-2xl">DogeWallet</CardTitle>
          <CardDescription>
            Login to access your Dogecoin wallet
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login" className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-username">Username</Label>
                  <div className="relative">
                    <Input
                      id="login-username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="Enter your username"
                      className="pl-10"
                      autoFocus
                    />
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showLoginPassword ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="pl-10 pr-10"
                    />
                    <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>
                
                {error && activeTab === "login" && (
                  <p className="text-sm text-red-500">{error}</p>
                )}
                
                <Button type="submit" className="w-full" size="lg">
                  <LogIn className="mr-2 h-4 w-4" />
                  Log In
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup" className="space-y-4">
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-username">
                    Username <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="signup-username"
                    value={signupUsername}
                    onChange={(e) => setSignupUsername(e.target.value)}
                    placeholder="Choose a username"
                    required
                    autoFocus={activeTab === "signup"}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email (optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="signup-password">
                    Password <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showSignupPassword ? "text" : "password"}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Create a password"
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                    >
                      {showSignupPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">
                    Confirm Password <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="confirm-password"
                    type={showSignupPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    required
                  />
                </div>
                
                {error && activeTab === "signup" && (
                  <p className="text-sm text-red-500">{error}</p>
                )}
                
                <Button type="submit" className="w-full" size="lg">
                  <UserPlus className="mr-2 h-4 w-4" />
                  Create Account
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
        
        <CardFooter className="flex justify-center text-sm text-muted-foreground">
          <div className="text-center">
            <Button 
              variant="link" 
              className="p-0 h-auto" 
              onClick={() => {
                // Set up demo mode with creator's wallet data
                localStorage.setItem("doge_logged_in", "true");
                localStorage.setItem("doge_demo_mode", "true");
                
                // Set up demo wallet with creator's address
                const creatorWallet = {
                  id: 1,
                  name: "Creator's Wallet",
                  address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
                  balance: "420.69",
                  network: "mainnet",
                  createdAt: new Date().toISOString()
                };
                
                // Set up demo user profile
                const creatorProfile = {
                  username: "DogeCreator",
                  email: "creator@dogewallet.app",
                  profilePicture: "/generated-icon.png",
                  bio: "Creator of the DogeWallet app",
                  socialLinks: {
                    twitter: "dogewallet",
                    github: "dogewallet"
                  }
                };
                
                // Save demo data to localStorage
                localStorage.setItem("doge_wallets", JSON.stringify([creatorWallet]));
                localStorage.setItem("doge_current_wallet", "1");
                localStorage.setItem("doge_cached_address", creatorWallet.address);
                localStorage.setItem("doge_cached_balance", creatorWallet.balance);
                localStorage.setItem("doge_current_user", JSON.stringify(creatorProfile));
                
                // Dispatch storage events
                window.dispatchEvent(
                  new StorageEvent("storage", {
                    key: "doge_logged_in",
                    newValue: "true",
                  })
                );
                
                window.dispatchEvent(
                  new StorageEvent("storage", {
                    key: "doge_current_wallet",
                    newValue: "1",
                  })
                );
                
                toast({
                  title: "Demo Mode",
                  description: "You're now using the app in creator demo mode",
                });
                
                onLogin();
              }}
            >
              Continue in Demo Mode
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}