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
import { 
  Loader2, UserPlus, Users, X, QrCode, Camera, Scan, 
  CheckCircle2, Copy, Link as LinkIcon, Mail, Github 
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
    queryFn: () => fetch(`/api/wallets/${currentWalletId}/contacts`).then(res => res.json()) as Promise<Contact[]>,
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

  // Helper function to check if a property exists
  const hasProperty = (obj: any, prop: string) => {
    return obj && typeof obj === 'object' && prop in obj;
  };

  return (
    <div className="container mx-auto max-w-4xl py-8 space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-6 w-6" />
            Add New Contact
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
                    <FormLabel>Contact Name</FormLabel>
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
                    <FormLabel>Dogecoin Address</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Dogecoin address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={mutation.isPending}
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding Contact...
                  </>
                ) : (
                  "Add Contact"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-6 w-6" />
            Scan QR Code
          </CardTitle>
          <CardDescription>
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
                    <QrCode className="h-20 w-20 text-amber-500 animate-pulse" />
                  </div>
                  <p className="text-sm font-medium">Scanning QR Code...</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={stopScanning}
                    className="mt-2"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Cancel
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
                <h3 className="font-medium">QR Code Scanned Successfully</h3>
                <p className="text-sm text-center text-muted-foreground">
                  Contact information has been added to the form above. Review and click "Add Contact" to save.
                </p>
                <Button
                  variant="outline"
                  onClick={resetScanner}
                  className="mt-2"
                >
                  Scan Another QR Code
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 px-4 text-center">
                <QrCode className="h-16 w-16 text-muted-foreground mb-2" />
                <h3 className="font-medium">No QR Code Detected</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  Scan a profile QR code to automatically add contact information
                </p>
                <Button 
                  onClick={startScanning}
                  className="bg-gradient-to-r from-amber-500 to-orange-500"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Start Scanning
                </Button>
              </div>
            )}
          </div>
          
          {/* Help text */}
          <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg text-sm mt-4">
            <h3 className="font-medium flex items-center text-amber-800 dark:text-amber-400">
              <Scan className="h-4 w-4 mr-2" />
              How to Use the QR Scanner
            </h3>
            <p className="mt-1 text-amber-700 dark:text-amber-300">
              Position a DogeWallet profile QR code in view of your camera. The scanner will automatically detect and process the contact information.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-6 w-6" />
            Your Contacts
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
                  className="flex items-center justify-between p-4 rounded-lg border relative cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setSelectedContact(selectedContact?.id === contact.id ? null : contact)}
                >
                  <div className="flex-1">
                    <h3 className="font-medium">{contact.name}</h3>
                    <div className="flex items-center mt-1">
                      <p className="text-sm text-muted-foreground truncate max-w-[180px] sm:max-w-[280px] md:max-w-[350px]">
                        {contact.address}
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
                          <Copy className="h-4 w-4 text-muted-foreground hover:text-primary" />
                        )}
                      </Button>
                    </div>
                    
                    {/* Expanded contact profile when selected */}
                    {selectedContact?.id === contact.id && contact.profileInfo && (
                      <div className="mt-4 pt-4 border-t border-dashed animate-fadeIn">
                        {hasProperty(contact.profileInfo, 'bio') && (
                          <div className="mb-3">
                            <h4 className="text-sm font-medium mb-1">Bio</h4>
                            <p className="text-sm text-muted-foreground">{contact.profileInfo.bio as string}</p>
                          </div>
                        )}
                        
                        {hasProperty(contact.profileInfo, 'socialLinks') && (
                          <div className="space-y-2">
                            <h4 className="text-sm font-medium">Social Links</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              {hasProperty(contact.profileInfo.socialLinks, 'website') && (
                                <a href={contact.profileInfo.socialLinks.website as string} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline overflow-hidden text-ellipsis">
                                  <LinkIcon className="h-3 w-3" /> Website
                                </a>
                              )}
                              {hasProperty(contact.profileInfo.socialLinks, 'twitter') && (
                                <a href={`https://x.com/${contact.profileInfo.socialLinks.twitter as string}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline">
                                  <XIcon className="h-3 w-3" /> @{contact.profileInfo.socialLinks.twitter as string}
                                </a>
                              )}
                              {hasProperty(contact.profileInfo.socialLinks, 'github') && (
                                <a href={`https://github.com/${contact.profileInfo.socialLinks.github as string}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline">
                                  <Github className="h-3 w-3" /> @{contact.profileInfo.socialLinks.github as string}
                                </a>
                              )}
                              {hasProperty(contact.profileInfo.socialLinks, 'email') && (
                                <a href={`mailto:${contact.profileInfo.socialLinks.email as string}`} className="flex items-center gap-1 text-blue-600 hover:underline">
                                  <Mail className="h-3 w-3" /> Email
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {/* Add a special indicator for GreatApe42069 */}
                  {contact.name === "GreatApe42069" || contact.address === "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH" ? (
                    <div className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 text-xs px-2 py-1 rounded-md">
                      Permanent Contact
                    </div>
                  ) : (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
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
                          <X className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Contact</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete this contact? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel onClick={() => setDeleteStageContact(null)}>
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => deleteMutation.mutate(contact.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No contacts yet. Add your first contact above.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}