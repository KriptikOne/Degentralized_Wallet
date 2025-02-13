import { useQuery } from "@tanstack/react-query";
import { type Contact } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Contact as ContactIcon, Plus, Home } from "lucide-react";
import { useLocation } from "wouter";

export default function Contacts() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [newContact, setNewContact] = useState({ name: "", address: "" });

  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const handleAddContact = async () => {
    if (!newContact.name.trim() || !newContact.address.trim()) {
      toast({
        title: "Error",
        description: "Please enter both name and address",
        variant: "destructive",
      });
      return;
    }

    try {
      await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newContact),
      });
      
      toast({
        title: "Success",
        description: "Contact added successfully",
      });
      
      setNewContact({ name: "", address: "" });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add contact",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 max-w-md mx-auto space-y-4 p-4 mb-16">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ContactIcon className="h-6 w-6" />
              Add New Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Contact Name"
              value={newContact.name}
              onChange={(e) => setNewContact(prev => ({ ...prev, name: e.target.value }))}
            />
            <Input
              placeholder="Dogecoin Address"
              value={newContact.address}
              onChange={(e) => setNewContact(prev => ({ ...prev, address: e.target.value }))}
            />
            <Button 
              className="w-full"
              onClick={handleAddContact}
              disabled={!newContact.name || !newContact.address}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Contact
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-lg font-medium">Your Contacts</h2>
          {contacts.length === 0 ? (
            <p className="text-center text-muted-foreground">No contacts yet</p>
          ) : (
            contacts.map((contact) => (
              <Card key={contact.id}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-medium">{contact.name}</h3>
                      <p className="text-sm text-muted-foreground font-mono">
                        {contact.address}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Bottom Navigation - Only Home */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="flex justify-center p-2">
          <button 
            className="flex flex-col items-center p-2"
            onClick={() => navigate("/")}
          >
            <Home className="h-5 w-5 mb-1" />
            <span className="text-xs">Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
