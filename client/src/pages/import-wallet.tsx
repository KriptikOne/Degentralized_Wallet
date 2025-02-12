import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertWalletSchema } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export default function ImportWallet() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const form = useForm({
    resolver: zodResolver(insertWalletSchema.extend({
      seedPhrase: z.string().min(1, "Seed phrase is required"),
    })),
    defaultValues: {
      name: "",
      address: "",
      privateKey: "",
      seedPhrase: "",
      balance: 0,
    },
  });

  const mutation = useMutation({
    mutationFn: async (values) => {
      await apiRequest("POST", "/api/wallets", values);
    },
    onSuccess: () => {
      toast({ title: "Wallet imported successfully" });
      navigate("/");
    },
  });

  return (
    <div className="max-w-md mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Import Existing Wallet</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wallet Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="seedPhrase"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Seed Phrase</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Enter your 12 or 24 word seed phrase" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button type="submit" className="w-full" disabled={mutation.isPending}>
                {mutation.isPending ? "Importing..." : "Import Wallet"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
