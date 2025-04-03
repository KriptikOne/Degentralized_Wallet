import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertWalletSchema, type InsertWallet } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { SeedPhraseWarning } from "@/components/seed-phrase-warning";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const importWalletSchema = insertWalletSchema.extend({
  importData: z.string().min(1, "Required"),
});

type ImportWalletFormData = z.infer<typeof importWalletSchema>;

export default function ImportWallet() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [showWarning, setShowWarning] = useState(true);
  const [importType, setImportType] = useState<"seed" | "private">("seed");

  const form = useForm<ImportWalletFormData>({
    resolver: zodResolver(importWalletSchema),
    defaultValues: {
      name: "Name Your Wallet",
      address: `D${Math.random().toString(36).slice(2, 10)}`,
      privateKey: "",
      seedPhrase: null,
      balance: 0,
      importData: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: ImportWalletFormData) => {
      const walletData: InsertWallet = {
        name: values.name,
        address: values.address,
        privateKey: importType === "private" ? values.importData : "generated-from-seed",
        seedPhrase: importType === "seed" ? values.importData : null,
        balance: 0,
      };
      await apiRequest("POST", "/api/wallets", walletData);
    },
    onSuccess: () => {
      toast({ title: "Wallet imported successfully" });
      navigate("/");
    },
  });

  const handleSubmit = (values: ImportWalletFormData) => {
    if (showWarning) {
      setShowWarning(true);
    } else {
      mutation.mutate(values);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <SeedPhraseWarning 
        isOpen={showWarning}
        onConfirm={() => {
          setShowWarning(false);
          const values = form.getValues();
          mutation.mutate(values);
        }}
        onCancel={() => {
          setShowWarning(false);
          navigate("/");
        }}
      />

      <Card>
        <CardHeader>
          <CardTitle>Import Existing Wallet</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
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

              <div className="space-y-2">
                <FormLabel>Import Type</FormLabel>
                <Select
                  onValueChange={(value: "seed" | "private") => {
                    setImportType(value);
                  }}
                  defaultValue={importType}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select import type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="seed">Seed Phrase</SelectItem>
                    <SelectItem value="private">Private Key</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <FormField
                control={form.control}
                name="importData"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {importType === "seed" ? "Seed Phrase" : "Private Key"}
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder={
                          importType === "seed"
                            ? "Enter your 12 or 24 word seed phrase"
                            : "Enter your private key"
                        }
                      />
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