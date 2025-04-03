import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { secureStorage } from '@/lib/secure-storage';
import { Checkbox } from '@/components/ui/checkbox';
import { ResetAppButton } from '@/components/ResetAppButton';

// Form validation schema
const signupSchema = z.object({
  username: z.string().min(3, { message: 'Username must be at least 3 characters' }).max(30),
  password: z.string().min(8, { message: 'Password must be at least 8 characters' })
    .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
    .regex(/[0-9]/, { message: 'Password must contain at least one number' }),
  confirmPassword: z.string(),
  enableBackup: z.boolean().default(true),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const { toast } = useToast();
  const [_, navigate] = useLocation();
  const [isCreating, setIsCreating] = useState(false);
  
  // Initialize form
  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: '',
      password: '',
      confirmPassword: '',
      enableBackup: true
    }
  });
  
  const onSubmit = async (values: SignupFormValues) => {
    setIsCreating(true);
    
    try {
      // Create wallet for the new profile
      const newWallet = {
        name: "My Wallet",
        address: `D${Math.random().toString(36).slice(2, 10)}`,
        privateKey: Math.random().toString(36).slice(2),
        balance: 0,
        seedPhrase: '' // Empty seedPhrase to satisfy TypeScript
      };
      
      // Create wallet directly in storage
      const localWallet = {
        ...newWallet,
        id: Date.now(), // Use timestamp as a temporary ID
        encryptedKey: newWallet.privateKey, // In a real app, this would be encrypted
        encryptedSeedPhrase: '', // Empty string for now
      };
      
      // Save to secure storage
      secureStorage.saveWallet(localWallet);
      
      // Set up user profile with password protection
      const passwordHash = await hashPassword(values.password);
      
      // Create a proper user profile object
      const newUser = {
        username: values.username,
        passwordHash: passwordHash,
        email: '',
        profilePicture: null,
        bio: '',
        walletAddress: newWallet.address,
        createdAt: new Date().toISOString(),
        socialLinks: {
          twitter: '',
          github: '',
          instagram: '',
          website: ''
        }
      };
      
      // Save the user profile to localStorage
      localStorage.setItem('doge_current_user', JSON.stringify(newUser));
      
      // Add to users list for persistence
      const existingUsers = JSON.parse(localStorage.getItem('doge_users') || '[]');
      existingUsers.push(newUser);
      localStorage.setItem('doge_users', JSON.stringify(existingUsers));
      
      // Set security settings
      const securitySettings = {
        passwordProtection: true,
        pinProtection: false,
        inactivityTimeout: 30, // 30 minutes default
        requireOnStartup: true,
        biometricEnabled: false,
        password: passwordHash, // Store password hash in security settings
        // Add explicit flags for password-only authentication
        passwordEnabled: true,
        pinEnabled: false,
        twoFactorEnabled: false
      };

      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      
      // Make sure we have auth flags properly set
      localStorage.setItem('doge_password_protection_enabled', 'true');
      localStorage.setItem('doge_pin_protection_enabled', 'false');
      
      // Save the username to localStorage to ensure it can be checked on login
      localStorage.setItem('doge_username', values.username);
      localStorage.setItem('doge_password_hash', passwordHash);
      
      // If backup is enabled, set up backup status
      if (values.enableBackup) {
        localStorage.setItem('doge_backup_status', 'enabled');
        localStorage.setItem('doge_backup_reminder', 'true');
      }
      
      // Set logged in state
      localStorage.setItem('doge_logged_in', 'true');
      
      // Set standard connection status (not demo or test)
      localStorage.setItem('doge_wallet_connection', 'standard');
      
      toast({
        title: "Profile Created Successfully",
        description: "Welcome to Đegentralized! Your new profile has been set up.",
      });
      
      // Navigate to home
      navigate("/");
    } catch (error) {
      console.error("Error creating profile:", error);
      toast({
        title: "Error",
        description: "Failed to create your profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };
  
  // Simple password hashing function
  // In a real app, use a proper crypto library for secure hashing
  const hashPassword = async (password: string): Promise<string> => {
    // This is a simplified hash for demo purposes
    return btoa(password + "salt123");
  };
  
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-background to-muted p-4">
      <Card className="w-full max-w-md shadow-lg border-primary/20">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Create Your Profile</CardTitle>
          <CardDescription className="text-center">
            Set up your Đegentralized profile to get started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your username" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="Create a strong password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="Confirm your password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="enableBackup"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Enable automatic backup</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Securely backup your wallet data to enable recovery if you forget your password
                      </p>
                    </div>
                  </FormItem>
                )}
              />
              
              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500" 
                disabled={isCreating}
              >
                {isCreating ? "Creating Profile..." : "Create Profile"}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="ghost" onClick={() => navigate("/")}>
            Back
          </Button>
          <div>
            <Button variant="link" onClick={() => navigate("/restore")}>
              Restore Profile
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}