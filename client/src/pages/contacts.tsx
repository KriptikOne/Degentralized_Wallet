import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertContactSchema, type Contact } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserPlus, Users, X } from "lucide-react";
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
import { useState } from "react";
import { Copy, CheckCircle2 } from "lucide-react";

export default function ContactsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const currentWalletId = 1; // TODO: Get this from wallet context
  const [deleteStageContact, setDeleteStageContact] = useState<number | null>(null);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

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
                  className="flex items-center justify-between p-4 rounded-lg border relative"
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
                        onClick={() => handleCopyAddress(contact.address)}
                      >
                        {copiedAddress === contact.address ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        ) : (
                          <Copy className="h-4 w-4 text-muted-foreground hover:text-primary" />
                        )}
                      </Button>
                    </div>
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
                          onClick={() => handleDelete(contact.id)}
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