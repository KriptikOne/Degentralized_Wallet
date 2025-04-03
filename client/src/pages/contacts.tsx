import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertContactSchema, type Contact } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Loader2, UserPlus, Users, X, QrCode, Camera, Scan, CheckCircle2, 
  Copy, Link as LinkIcon, Mail, Github, MessageSquare, Send, 
  FileText, Video, Instagram, Linkedin, ExternalLink
} from "lucide-react";
import { TbBrandX as XIcon } from "react-icons/tb";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";

// Add CSS for fade-in animation
const animationStyles = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .animate-fadeIn {
    animation: fadeIn 0.3s ease-in-out forwards;
  }
`;

// Mock QR scanner functionality - in a real app, this would use an actual camera and scanner library
function useQRScanner() {
  const [scanning, setScanning] = useState(false);
  const [scannedText, setScannedText] = useState<string | null>(null);
  
  const startScanning = () => {
    setScanning(true);
    // Simulate scanning delay
    setTimeout(() => {
      // For demo purposes, we'll simulate scanning a QR code with contact info
      const mockContactData = JSON.stringify({
        name: "Shibu Inu",
        address: "DDogepartyxxxxxxxxxxxxxxxxxxxxxy2uyh5",
        type: "contact"
      });
      
      setScannedText(mockContactData);
      setScanning(false);
    }, 2000);
  };
  
  const stopScanning = () => {
    setScanning(false);
  };
  
  const resetScanner = () => {
    setScannedText(null);
  };
  
  return { scanning, scannedText, startScanning, stopScanning, resetScanner };
}

export default function ContactsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const currentWalletId = 1; // TODO: Get this from wallet context
  const [deleteStageContact, setDeleteStageContact] = useState<number | null>(null);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const { scanning, scannedText, startScanning, stopScanning, resetScanner } = useQRScanner();

  const form = useForm({
    resolver: zodResolver(insertContactSchema),
    defaultValues: {
      walletId: currentWalletId,
      name: "",
      address: "",
    },
  });

  const { data: contacts, isLoading } = useQuery({
    queryKey: ['/api/wallets', currentWalletId, 'contacts'],
    queryFn: async () => {
      const response = await fetch(`/api/wallets/${currentWalletId}/contacts`);
      const data = await response.json() as Contact[];
      console.log("Contacts data:", data);
      return data;
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: any) => {
      await apiRequest('POST', '/api/contacts', values);
    },
    onSuccess: () => {
      toast({ title: "Contact added successfully" });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/wallets', currentWalletId, 'contacts'] });
    },
    onError: (error) => {
      toast({
        title: "Failed to add contact",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (contactId: number) => {
      await apiRequest('DELETE', `/api/contacts/${contactId}`);
    },
    onSuccess: () => {
      toast({ title: "Contact deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/wallets', currentWalletId, 'contacts'] });
      setDeleteStageContact(null);
    },
    onError: (error) => {
      toast({
        title: "Failed to delete contact",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    },
  });

  // Form submission handler
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const values = form.getValues();
    mutation.mutate(values);
  };

  const handleDelete = (contactId: number) => {
    if (deleteStageContact === contactId) {
      deleteMutation.mutate(contactId);
    } else {
      setDeleteStageContact(contactId);
      // Auto-reset after 3 seconds
      setTimeout(() => setDeleteStageContact(null), 3000);
    }
  };
  
  // Handle copying address to clipboard
  const handleCopyAddress = (address: string) => {
    // Create a temporary input element to use for copying
    const tempInput = document.createElement('input');
    tempInput.value = address;
    document.body.appendChild(tempInput);
    tempInput.select();
    
    // Try to use the clipboard API first, fall back to execCommand
    try {
      // Use clipboard API if available
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address)
          .then(() => {
            handleCopySuccess(address);
          })
          .catch(() => {
            // If clipboard API fails, try document.execCommand
            document.execCommand('copy');
            handleCopySuccess(address);
          });
      } else {
        // For browsers without clipboard API
        document.execCommand('copy');
        handleCopySuccess(address);
      }
    } catch (err) {
      console.error("Failed to copy address: ", err);
      toast({ 
        title: "Failed to copy", 
        description: "Please try copying the address manually.",
        variant: "destructive"
      });
    } finally {
      // Clean up the temporary element
      document.body.removeChild(tempInput);
    }
  };
  
  // Separate function to handle successful copy
  const handleCopySuccess = (addressToCopy: string) => {
    setCopiedAddress(addressToCopy);
    toast({ 
      title: "Address copied", 
      description: "The address has been copied to your clipboard."
    });
    // Reset the copied state after 2 seconds
    setTimeout(() => setCopiedAddress(null), 2000);
  };
  
  // Handle scanned QR code data
  useEffect(() => {
    if (scannedText) {
      try {
        // Parse the scanned data
        const contactData = JSON.parse(scannedText);
        
        if (contactData.type === 'contact' && contactData.name && contactData.address) {
          // Populate the form with scanned data
          form.setValue('name', contactData.name);
          form.setValue('address', contactData.address);
          
          toast({
            title: "QR Code Scanned",
            description: `Contact information for ${contactData.name} detected. Review and add to your contacts.`,
          });
        } else {
          toast({
            title: "Invalid QR Code",
            description: "This QR code doesn't contain valid contact information.",
            variant: "destructive"
          });
        }
        
        // Reset scanner after processing
        resetScanner();
      } catch (error) {
        console.error("Error parsing QR code data:", error);
        toast({
          title: "Invalid QR Code Format",
          description: "The scanned QR code couldn't be recognized as a contact.",
          variant: "destructive"
        });
        resetScanner();
      }
    }
  }, [scannedText, resetScanner, form, toast]);

  // Helper function to check if a property exists and is not undefined
  const hasProperty = (obj: any, prop: string): boolean => {
    return obj && typeof obj === 'object' && prop in obj && obj[prop] !== undefined;
  };
  
  // Helper function to get initials from name
  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };
  
  // Helper function to safely get values from the profile info 
  const getProfileValue = (contact: any, path: string[]): any => {
    let current = contact.profileInfo;
    if (!current) return undefined;
    
    for (const key of path) {
      if (!current[key]) return undefined;
      current = current[key];
    }
    
    return current;
  };

  return (
    <>
      {/* Add the animation styles */}
      <style>{animationStyles}</style>
      
      <div className="container mx-auto max-w-4xl py-8 space-y-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-6 w-6 doge-glow" />
              <span className="stable-gold-glow">Add New Contact</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={onSubmit} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="stable-gold-glow">Contact Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter contact name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="stable-gold-glow">Dogecoin Address</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter Dogecoin address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full doge-button-glow"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin doge-glow" />
                      <span className="stable-gold-glow">Adding Contact...</span>
                    </>
                  ) : (
                    <span className="stable-gold-glow">Add Contact</span>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-6 w-6 doge-glow" />
              <span className="stable-gold-glow">Scan QR Code</span>
            </CardTitle>
            <CardDescription className="stable-gold-glow">
              Scan a profile QR code to quickly add a contact
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div 
              ref={cameraRef}
              className={`relative aspect-square border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/20 overflow-hidden ${
                scanning ? "border-amber-500" : "border-muted-foreground"
              }`}
            >
              {scanning ? (
                <>
                  <div className="absolute inset-0 bg-black/5"></div>
                  <div className="relative z-10 flex flex-col items-center gap-2">
                    <div className="animate-pulse bg-amber-500/20 w-40 h-40 flex items-center justify-center rounded-lg">
                      <QrCode className="h-20 w-20 text-amber-500 animate-pulse doge-glow" />
                    </div>
                    <p className="text-sm font-medium">Scanning QR Code...</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={stopScanning}
                      className="mt-2 doge-button-glow"
                    >
                      <X className="h-4 w-4 mr-1 doge-glow" />
                      <span className="stable-gold-glow">Cancel</span>
                    </Button>
                  </div>
                  
                  {/* Scan animation */}
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-amber-500 animate-scan"></div>
                </>
              ) : scannedText ? (
                <div className="flex flex-col items-center gap-4 p-6">
                  <div className="bg-green-100 dark:bg-green-900/20 p-3 rounded-full">
                    <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="font-medium stable-gold-glow">QR Code Scanned Successfully</h3>
                  <p className="text-sm text-center text-muted-foreground">
                    Contact information has been added to the form above. Review and click "Add Contact" to save.
                  </p>
                  <Button
                    variant="outline"
                    onClick={resetScanner}
                    className="mt-2 doge-button-glow"
                  >
                    <QrCode className="h-4 w-4 mr-2 doge-glow" />
                    <span className="stable-gold-glow">Scan Another QR Code</span>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 px-4 text-center">
                  <QrCode className="h-16 w-16 text-muted-foreground mb-2 doge-glow" />
                  <h3 className="font-medium stable-gold-glow">No QR Code Detected</h3>
                  <p className="text-sm text-muted-foreground mb-2 stable-gold-glow">
                    Scan a profile QR code to automatically add contact information
                  </p>
                  <Button 
                    onClick={startScanning}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 doge-button-glow"
                  >
                    <Camera className="h-4 w-4 mr-2 doge-glow" />
                    <span className="stable-gold-glow">Start Scanning</span>
                  </Button>
                </div>
              )}
            </div>
            
            {/* Help text */}
            <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg text-sm mt-4">
              <h3 className="font-medium flex items-center text-amber-800 dark:text-amber-400 stable-gold-glow">
                <Scan className="h-4 w-4 mr-2 doge-glow" />
                <span className="stable-gold-glow">How to Use the QR Scanner</span>
              </h3>
              <p className="mt-1 text-amber-700 dark:text-amber-300">
                Position a Đegentralized profile QR code in view of your camera. The scanner will automatically detect and process the contact information.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-6 w-6 doge-glow" />
              <span className="stable-gold-glow">Your Contacts</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : contacts && contacts.length > 0 ? (
              <div className="space-y-4">
                {contacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="rounded-lg border relative cursor-pointer hover:bg-muted/50 transition-colors overflow-hidden"
                    onClick={() => setSelectedContact(selectedContact?.id === contact.id ? null : contact)}
                  >
                    {/* Collapsed contact view */}
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3 flex-1">
                        <Avatar className="h-10 w-10 border border-primary/20">
                          {hasProperty(contact.profileInfo || {}, 'profilePicture') ? (
                            <AvatarImage 
                              src={(contact.profileInfo as any)?.profilePicture}
                              alt={contact.name}
                              onError={(e) => {
                                console.error(`Error loading image: ${(contact.profileInfo as any)?.profilePicture}`);
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <AvatarFallback>
                              {getInitials(contact.name)}
                            </AvatarFallback>
                          )}
                        </Avatar>
                        <div>
                          <h3 className="font-medium stable-gold-glow">{contact.name}</h3>
                          <div className="flex items-center">
                            <p className="text-xs text-muted-foreground truncate max-w-[160px] sm:max-w-[260px] md:max-w-[320px]">
                              {contact.address.substring(0, 6)}...{contact.address.substring(contact.address.length - 4)}
                            </p>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6 ml-1 rounded-full"
                              onClick={(e) => {
                                e.stopPropagation(); // Prevent opening contact details when clicking copy button
                                handleCopyAddress(contact.address);
                              }}
                            >
                              {copiedAddress === contact.address ? (
                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                              ) : (
                                <Copy className="h-4 w-4 text-muted-foreground hover:text-primary doge-glow" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                      
                      {/* Special badge for permanent contacts */}
                      {contact.name === "GreatApe42069" || contact.address === "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH" ? (
                        <Badge variant="outline" className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border-none">
                          Creator
                        </Badge>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`absolute top-2 right-2 hover:bg-destructive/10 ${
                            deleteStageContact === contact.id ? 'text-destructive' : 'text-muted-foreground'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent opening contact details
                            handleDelete(contact.id);
                          }}
                        >
                          <X className="h-4 w-4 doge-glow" />
                        </Button>
                      )}
                    </div>
                    
                    {/* Expanded contact profile when selected */}
                    {selectedContact?.id === contact.id && (
                      <div className="animate-fadeIn border-t">
                        <div className="p-4 pt-6 flex flex-col items-center text-center">
                          <Avatar className="h-20 w-20 mb-3 border-2 border-primary/20">
                            {hasProperty(contact.profileInfo || {}, 'profilePicture') ? (
                              <AvatarImage 
                                src={(contact.profileInfo as any)?.profilePicture}
                                alt={contact.name}
                                onError={(e) => {
                                  console.error(`Error loading expanded image: ${(contact.profileInfo as any)?.profilePicture}`);
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : (
                              <AvatarFallback className="text-xl">
                                {getInitials(contact.name)}
                              </AvatarFallback>
                            )}
                          </Avatar>
                          
                          <h3 className="font-medium text-lg mb-1 stable-gold-glow">{contact.name}</h3>
                          
                          <div className="font-mono text-xs text-muted-foreground mb-2 flex items-center">
                            {contact.address.substring(0, 8)}...{contact.address.substring(contact.address.length - 8)}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-6 w-6 ml-1" 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyAddress(contact.address);
                              }}
                            >
                              <Copy className="h-3 w-3 doge-glow" />
                            </Button>
                          </div>
                          
                          {hasProperty(contact.profileInfo || {}, 'bio') && (
                            <p className="text-sm text-muted-foreground mt-2 max-w-md">
                              {(contact.profileInfo as any)?.bio}
                            </p>
                          )}
                        </div>
                        
                        <div className="px-4 pb-4">
                          {hasProperty(contact.profileInfo || {}, 'socialLinks') &&
                           Object.keys((contact.profileInfo as any).socialLinks).length > 0 && (
                            <>
                              <Separator className="my-4" />
                              <h4 className="text-sm font-medium mb-3 stable-gold-glow">Social Links</h4>
                              <div className="grid grid-cols-2 gap-3">
                                {hasProperty((contact.profileInfo as any).socialLinks, 'website') && (
                                  <a 
                                    href={
                                      (contact.profileInfo as any).socialLinks.website.startsWith('http') 
                                        ? (contact.profileInfo as any).socialLinks.website 
                                        : `https://${(contact.profileInfo as any).socialLinks.website}`
                                    } 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <LinkIcon className="h-4 w-4 mr-2 text-blue-600 doge-glow" />
                                    <span className="text-sm truncate">Website</span>
                                  </a>
                                )}
                                
                                {/* Additional Websites */}
                                {hasProperty((contact.profileInfo as any).socialLinks, 'additionalWebsites') && 
                                 Array.isArray((contact.profileInfo as any).socialLinks.additionalWebsites) &&
                                 (contact.profileInfo as any).socialLinks.additionalWebsites.length > 0 && (
                                  <>
                                    {(contact.profileInfo as any).socialLinks.additionalWebsites.map((website: string, index: number) => (
                                      <a 
                                        key={`additional-website-${index}`}
                                        href={website.startsWith('http') ? website : `https://${website}`}
                                        target="_blank" 
                                        rel="noreferrer" 
                                        className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <LinkIcon className="h-4 w-4 mr-2 text-blue-600 doge-glow" />
                                        <span className="text-sm truncate">
                                          {website.length > 30 ? website.substring(0, 27) + '...' : website}
                                        </span>
                                      </a>
                                    ))}
                                  </>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'x') ? (
                                  <a 
                                    href={`https://x.com/${((contact.profileInfo as any).socialLinks.x as string).replace('@', '')}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <XIcon className="h-4 w-4 mr-2 text-gray-800 doge-glow" />
                                    <span className="text-sm truncate">
                                      @{((contact.profileInfo as any).socialLinks.x as string).replace('@', '')}
                                    </span>
                                  </a>
                                ) : hasProperty((contact.profileInfo as any).socialLinks, 'twitter') && (
                                  <a 
                                    href={`https://x.com/${((contact.profileInfo as any).socialLinks.twitter as string).replace('@', '')}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <XIcon className="h-4 w-4 mr-2 text-gray-800 doge-glow" />
                                    <span className="text-sm truncate">
                                      @{((contact.profileInfo as any).socialLinks.twitter as string).replace('@', '')}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'discord') && (
                                  <a 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted cursor-pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText((contact.profileInfo as any).socialLinks.discord as string);
                                      toast({ title: "Discord username copied to clipboard" });
                                    }}
                                  >
                                    <MessageSquare className="h-4 w-4 mr-2 text-indigo-500 doge-glow" />
                                    <span className="text-sm truncate">
                                      {((contact.profileInfo as any).socialLinks.discord as string)}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'telegram') && (
                                  <a 
                                    href={`https://t.me/${((contact.profileInfo as any).socialLinks.telegram as string).replace('@', '')}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Send className="h-4 w-4 mr-2 text-blue-500 doge-glow" />
                                    <span className="text-sm truncate">
                                      @{((contact.profileInfo as any).socialLinks.telegram as string).replace('@', '')}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'github') && (
                                  <a 
                                    href={`https://github.com/${((contact.profileInfo as any).socialLinks.github as string).replace('@', '')}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Github className="h-4 w-4 mr-2 doge-glow" />
                                    <span className="text-sm truncate">
                                      @{((contact.profileInfo as any).socialLinks.github as string).replace('@', '')}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'tiktok') && (
                                  <a 
                                    href={`https://tiktok.com/@${((contact.profileInfo as any).socialLinks.tiktok as string).replace('@', '')}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Video className="h-4 w-4 mr-2 text-black doge-glow" />
                                    <span className="text-sm truncate">
                                      @{((contact.profileInfo as any).socialLinks.tiktok as string).replace('@', '')}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'reddit') && (
                                  <a 
                                    href={`https://reddit.com/u/${((contact.profileInfo as any).socialLinks.reddit as string).replace('u/', '')}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <FileText className="h-4 w-4 mr-2 text-orange-500 doge-glow" />
                                    <span className="text-sm truncate">
                                      u/{((contact.profileInfo as any).socialLinks.reddit as string).replace('u/', '')}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'email') && (
                                  <a 
                                    href={`mailto:${(contact.profileInfo as any).socialLinks.email as string}`}
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Mail className="h-4 w-4 mr-2 text-blue-500 doge-glow" />
                                    <span className="text-sm truncate">
                                      {((contact.profileInfo as any).socialLinks.email as string)}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'linkedin') && (
                                  <a 
                                    href={`https://linkedin.com/in/${(contact.profileInfo as any).socialLinks.linkedin as string}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Linkedin className="h-4 w-4 mr-2 text-blue-600 doge-glow" />
                                    <span className="text-sm truncate">
                                      {((contact.profileInfo as any).socialLinks.linkedin as string)}
                                    </span>
                                  </a>
                                )}
                                
                                {hasProperty((contact.profileInfo as any).socialLinks, 'instagram') && (
                                  <a 
                                    href={`https://instagram.com/${((contact.profileInfo as any).socialLinks.instagram as string).replace('@', '')}`}
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center p-2 rounded-md bg-muted/50 hover:bg-muted"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Instagram className="h-4 w-4 mr-2 text-pink-500 doge-glow" />
                                    <span className="text-sm truncate">
                                      @{((contact.profileInfo as any).socialLinks.instagram as string).replace('@', '')}
                                    </span>
                                  </a>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="bg-muted rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <Users className="h-6 w-6 text-muted-foreground doge-glow" />
                </div>
                <h3 className="font-medium mb-1 stable-gold-glow">No Contacts Yet</h3>
                <p className="text-sm text-muted-foreground">
                  Add your first contact using the form above
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}