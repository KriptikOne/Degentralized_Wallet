import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ChevronDown, ChevronUp, ExternalLink, Copy } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface TransactionDetailsProps {
  txid: string;
  isExpanded: boolean;
  onToggle: () => void;
}

interface TransactionInput {
  prevTxid: string;
  vout: number;
  value: number;
  addresses: string[];
  scriptType: string;
}

interface TransactionOutput {
  n: number;
  value: number;
  scriptPubKey: string;
  addresses: string[];
  scriptType: string;
}

interface InscriptionEvent {
  event: string;
  inscriptionId: string;
  to: string;
}

interface TransactionMetadata {
  txid: string;
  blockHash: string;
  blockHeight: number;
  confirmations: number;
  time: string;
  fees: number;
  size: number;
  version: number;
  inputs: TransactionInput[];
  outputs: TransactionOutput[];
  inscriptionEvent?: InscriptionEvent;
}

export default function TransactionDetails({ txid, isExpanded, onToggle }: TransactionDetailsProps) {
  const { data: txDetails, isLoading, error } = useQuery<{ metadata: TransactionMetadata }>({
    queryKey: [`/api/blockchain/transaction/${txid}`],
    enabled: isExpanded,
    staleTime: 30000, // Cache for 30 seconds
  });

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const formatAddress = (address: string) => {
    if (address.length > 12) {
      return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }
    return address;
  };

  const formatValue = (value: number | null | undefined) => {
    if (value === null || value === undefined || isNaN(value)) {
      return "0.00000000";
    }
    return value.toFixed(8);
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  if (!isExpanded) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggle}
        className="w-full justify-between text-xs p-1"
      >
        <span>Show Details</span>
        <ChevronDown className="h-3 w-3" />
      </Button>
    );
  }

  return (
    <div className="mt-2 space-y-3">
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggle}
        className="w-full justify-between text-xs p-1"
      >
        <span>Hide Details</span>
        <ChevronUp className="h-3 w-3" />
      </Button>

      {isLoading && (
        <div className="p-3 text-center text-sm text-muted-foreground">
          Loading transaction details...
        </div>
      )}

      {error && (
        <div className="p-3 text-center text-sm text-red-500">
          Failed to load transaction details
        </div>
      )}

      {txDetails?.metadata && (
        <Card className="bg-background/50">
          <CardContent className="p-3 space-y-3 text-xs">
            {/* Block Information */}
            <div>
              <h4 className="font-medium text-sm mb-2">Block Information</h4>
              <div className="space-y-1">
                {txDetails.metadata.blockHash && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Block Hash:</span>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs">{formatAddress(txDetails.metadata.blockHash)}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(txDetails.metadata.blockHash, 'blockHash')}
                        className="h-4 w-4 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                )}
                {txDetails.metadata.blockHeight && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Block Height:</span>
                    <span className="font-mono">{txDetails.metadata.blockHeight.toLocaleString()}</span>
                  </div>
                )}
                {txDetails.metadata.confirmations !== undefined && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Confirmations:</span>
                    <Badge variant={txDetails.metadata.confirmations > 0 ? "default" : "secondary"}>
                      {txDetails.metadata.confirmations}
                    </Badge>
                  </div>
                )}
                {txDetails.metadata.time && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Time:</span>
                    <span className="font-mono">{formatDate(txDetails.metadata.time)}</span>
                  </div>
                )}
                {txDetails.metadata.fees !== undefined && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Fees:</span>
                    <span className="font-mono">{formatValue(txDetails.metadata.fees)} DOGE</span>
                  </div>
                )}
                {txDetails.metadata.size && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Size:</span>
                    <span className="font-mono">{txDetails.metadata.size} bytes</span>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Inputs */}
            <div>
              <h4 className="font-medium text-sm mb-2">
                {txDetails.metadata.inputs?.length || 0} Input{(txDetails.metadata.inputs?.length || 0) !== 1 ? 's' : ''}
              </h4>
              <div className="space-y-2">
                {(txDetails.metadata.inputs || []).map((input: TransactionInput, index: number) => (
                  <div key={index} className="p-2 bg-muted/50 rounded">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-mono text-xs">{formatAddress(input.prevTxid)}:{input.vout}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(`${input.prevTxid}:${input.vout}`, `input-${index}`)}
                        className="h-4 w-4 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Value:</span>
                      <span className="font-mono">{formatValue(input.value)} DOGE</span>
                    </div>
                    {(input.addresses?.length || 0) > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Address:</span>
                        <span className="font-mono">{formatAddress(input.addresses?.[0] || '')}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Script Type:</span>
                      <Badge variant="outline">{input.scriptType}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            {/* Outputs */}
            <div>
              <h4 className="font-medium text-sm mb-2">
                {txDetails.metadata.outputs?.length || 0} Output{(txDetails.metadata.outputs?.length || 0) !== 1 ? 's' : ''}
              </h4>
              <div className="space-y-2">
                {(txDetails.metadata.outputs || []).map((output: TransactionOutput, index: number) => (
                  <div key={index} className="p-2 bg-muted/50 rounded">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-mono text-xs">{txDetails.metadata.txid}:{output.n}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(`${txDetails.metadata.txid}:${output.n}`, `output-${index}`)}
                        className="h-4 w-4 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Value:</span>
                      <span className="font-mono">{formatValue(output.value)} DOGE</span>
                    </div>
                    {(output.addresses?.length || 0) > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Address:</span>
                        <span className="font-mono">{formatAddress(output.addresses?.[0] || '')}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Script Type:</span>
                      <Badge variant="outline">{output.scriptType}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Inscription Event */}
            {txDetails.metadata.inscriptionEvent && (
              <>
                <Separator />
                <div>
                  <h4 className="font-medium text-sm mb-2">Inscription Event</h4>
                  <div className="p-2 bg-muted/50 rounded space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Event:</span>
                      <Badge variant="default">{txDetails.metadata.inscriptionEvent.event}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Inscription ID:</span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-xs">{formatAddress(txDetails.metadata.inscriptionEvent.inscriptionId)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(txDetails.metadata.inscriptionEvent?.inscriptionId || '', 'inscriptionId')}
                          className="h-4 w-4 p-0"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">To:</span>
                      <span className="font-mono">{formatAddress(txDetails.metadata.inscriptionEvent.to)}</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* External Links */}
            <Separator />
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`https://dogechain.info/tx/${txid}`, '_blank')}
                className="text-xs"
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Dogechain
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`https://wonky-ord.dogeord.io/tx/${txid}`, '_blank')}
                className="text-xs"
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Wonky-ord
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}