/**
 * Dunes Transaction Builder
 * 
 * Creates Dunes (Dogecoin Runes) transactions for fungible tokens.
 * Works with SPV node and bitcoinjs-lib - NO SNAP REQUIRED.
 * 
 * Dunes Protocol:
 * - Uses OP_RETURN with protocol identifier 'D' (Dogecoin)
 * - Operations: etch, mint, transfer
 * - Format: Runestone encoded in OP_RETURN
 */

import * as bitcoin from 'bitcoinjs-lib';
import { utxoService, UTXO } from './utxo-service';

// Dogecoin network parameters
const DOGECOIN_NETWORK: bitcoin.Network = {
  messagePrefix: '\x19Dogecoin Signed Message:\n',
  bech32: 'doge',
  bip32: {
    public: 0x02facafd,
    private: 0x02fac398,
  },
  pubKeyHash: 0x1e,
  scriptHash: 0x16,
  wif: 0x9e,
};

// Dunes protocol constants
const DUNES_PROTOCOL_ID = 'D'; // Dogecoin identifier (NOT 'R' for Bitcoin)
const DUNES_OP_RETURN_MARKER = Buffer.from('D', 'utf8');

export interface DuneEtchParams {
  fromAddress: string;
  name: string; // Dune name (supports bullet • separator)
  symbol: string; // Token symbol
  divisibility: number; // 0-18 decimal places
  supply?: string; // Total supply (optional, can mint later)
  cap?: string; // Per-mint cap
  turbo?: boolean; // Enable turbo mode
  premine?: string; // Premine amount
  feeRate?: number;
}

export interface DuneMintParams {
  fromAddress: string;
  duneId: string; // Format: block:index
  amount: string;
  feeRate?: number;
}

export interface DuneTransferParams {
  fromAddress: string;
  toAddress: string;
  duneId: string;
  amount: string;
  feeRate?: number;
}

export interface DuneTransaction {
  tx: string; // Hex of transaction
  txid: string; // Transaction ID
  fee: number; // Fee in DOGE
  duneId?: string; // Dune ID (for etch operation)
}

/**
 * Dunes Transaction Builder
 * Creates Dunes token transactions using OP_RETURN
 */
export class DunesTransactionBuilder {
  /**
   * Validate Dune name
   * Can contain letters, numbers, and bullet separator (•)
   */
  private static validateName(name: string): void {
    if (!name || name.length === 0) {
      throw new Error('Dune name is required');
    }
    if (name.length > 32) {
      throw new Error('Dune name must be 32 characters or less');
    }
    // Allow letters, numbers, and bullet
    if (!/^[A-Z0-9•]+$/i.test(name)) {
      throw new Error('Dune name can only contain letters, numbers, and bullet (•)');
    }
  }

  /**
   * Validate divisibility (0-18)
   */
  private static validateDivisibility(divisibility: number): void {
    if (divisibility < 0 || divisibility > 18) {
      throw new Error('Divisibility must be between 0 and 18');
    }
  }

  /**
   * Validate Dune ID format (block:index)
   */
  private static validateDuneId(duneId: string): void {
    if (!/^\d+:\d+$/.test(duneId)) {
      throw new Error('Dune ID must be in format block:index (e.g., "5430745:36")');
    }
  }

  /**
   * Validate amount
   */
  private static validateAmount(amount: string): void {
    if (!amount || amount.length === 0) {
      throw new Error('Amount is required');
    }
    if (!/^\d+$/.test(amount)) {
      throw new Error('Amount must be a valid integer');
    }
    if (BigInt(amount) <= 0n) {
      throw new Error('Amount must be greater than 0');
    }
  }

  /**
   * Create Runestone (OP_RETURN data for Dunes)
   * Simplified version - full implementation would use proper encoding
   */
  private static createRunestone(operation: 'etch' | 'mint' | 'transfer', data: any): Buffer {
    // Runestone format (simplified):
    // [Protocol ID 'D'][Operation][Data...]
    
    const parts: Buffer[] = [DUNES_OP_RETURN_MARKER];
    
    // Add operation byte
    let opByte: number;
    switch (operation) {
      case 'etch':
        opByte = 0x01;
        break;
      case 'mint':
        opByte = 0x02;
        break;
      case 'transfer':
        opByte = 0x03;
        break;
    }
    parts.push(Buffer.from([opByte]));

    // Encode data based on operation
    if (operation === 'etch') {
      // Etch: name, symbol, divisibility, supply, etc.
      parts.push(Buffer.from(data.name, 'utf8'));
      parts.push(Buffer.from(data.symbol, 'utf8'));
      parts.push(Buffer.from([data.divisibility]));
      
      if (data.supply) {
        const supplyBuf = Buffer.alloc(8);
        supplyBuf.writeBigUInt64LE(BigInt(data.supply));
        parts.push(supplyBuf);
      }
      
      if (data.turbo) {
        parts.push(Buffer.from([0x01])); // Turbo flag
      }
    } else if (operation === 'mint' || operation === 'transfer') {
      // Mint/Transfer: dune ID and amount
      const [block, index] = data.duneId.split(':');
      const blockBuf = Buffer.alloc(4);
      blockBuf.writeUInt32LE(parseInt(block, 10));
      const indexBuf = Buffer.alloc(4);
      indexBuf.writeUInt32LE(parseInt(index, 10));
      
      parts.push(blockBuf);
      parts.push(indexBuf);
      
      const amountBuf = Buffer.alloc(8);
      amountBuf.writeBigUInt64LE(BigInt(data.amount));
      parts.push(amountBuf);
    }

    return Buffer.concat(parts);
  }

  /**
   * Etch a new Dune (create token)
   */
  static async etch(params: DuneEtchParams): Promise<DuneTransaction> {
    // Validate parameters
    this.validateName(params.name);
    this.validateDivisibility(params.divisibility);
    if (params.supply) {
      this.validateAmount(params.supply);
    }
    if (params.cap) {
      this.validateAmount(params.cap);
    }
    if (params.premine) {
      this.validateAmount(params.premine);
    }

    // Get UTXOs
    const utxos = await utxoService.getUTXOs(params.fromAddress);
    const feeRate = params.feeRate || 1.0;
    
    // Select UTXOs for transaction
    const selectedUTXOs = utxoService.selectUTXOsForTransaction(
      utxos,
      0.01, // Small amount for etch
      feeRate
    );

    // Create Runestone
    const runestone = this.createRunestone('etch', {
      name: params.name,
      symbol: params.symbol,
      divisibility: params.divisibility,
      supply: params.supply,
      turbo: params.turbo,
    });

    // Build transaction
    const tx = new bitcoin.Transaction();
    tx.version = 1;

    // Add inputs
    let totalInput = 0;
    for (const utxo of selectedUTXOs) {
      tx.addInput(
        Buffer.from(utxo.txid, 'hex').reverse(),
        utxo.vout
      );
      totalInput += utxo.amount;
    }

    // Add OP_RETURN output with Runestone
    const opReturnScript = bitcoin.script.compile([
      bitcoin.opcodes.OP_RETURN,
      runestone,
    ]);
    tx.addOutput(opReturnScript, BigInt(0));

    // Add output for change
    const txSize = tx.byteLength() / 1000;
    const fee = feeRate * txSize;
    const change = totalInput - fee;

    if (change > 0.001) {
      tx.addOutput(
        bitcoin.address.toOutputScript(params.fromAddress, DOGECOIN_NETWORK),
        BigInt(Math.floor(change * 100000000))
      );
    }

    const txHex = tx.toHex();
    const txid = tx.getId();
    
    // Dune ID will be determined by block height:index when mined
    // For now, return placeholder
    const duneId = `pending:pending`;

    return {
      tx: txHex,
      txid,
      fee,
      duneId,
    };
  }

  /**
   * Mint Dune tokens
   */
  static async mint(params: DuneMintParams): Promise<DuneTransaction> {
    // Validate parameters
    this.validateDuneId(params.duneId);
    this.validateAmount(params.amount);

    // Get UTXOs
    const utxos = await utxoService.getUTXOs(params.fromAddress);
    const feeRate = params.feeRate || 1.0;
    
    // Select UTXOs
    const selectedUTXOs = utxoService.selectUTXOsForTransaction(
      utxos,
      0.01,
      feeRate
    );

    // Create Runestone
    const runestone = this.createRunestone('mint', {
      duneId: params.duneId,
      amount: params.amount,
    });

    // Build transaction
    const tx = new bitcoin.Transaction();
    tx.version = 1;

    // Add inputs
    let totalInput = 0;
    for (const utxo of selectedUTXOs) {
      tx.addInput(
        Buffer.from(utxo.txid, 'hex').reverse(),
        utxo.vout
      );
      totalInput += utxo.amount;
    }

    // Add OP_RETURN output with Runestone
    const opReturnScript = bitcoin.script.compile([
      bitcoin.opcodes.OP_RETURN,
      runestone,
    ]);
    tx.addOutput(opReturnScript, BigInt(0));

    // Add output for minted tokens (to sender)
    tx.addOutput(
      bitcoin.address.toOutputScript(params.fromAddress, DOGECOIN_NETWORK),
      BigInt(Math.floor(0.001 * 100000000)) // Nominal amount
    );

    // Add change output
    const txSize = tx.byteLength() / 1000;
    const fee = feeRate * txSize;
    const change = totalInput - 0.001 - fee;

    if (change > 0.001) {
      tx.addOutput(
        bitcoin.address.toOutputScript(params.fromAddress, DOGECOIN_NETWORK),
        BigInt(Math.floor(change * 100000000))
      );
    }

    return {
      tx: tx.toHex(),
      txid: tx.getId(),
      fee,
    };
  }

  /**
   * Transfer Dune tokens
   */
  static async transfer(params: DuneTransferParams): Promise<DuneTransaction> {
    // Validate parameters
    this.validateDuneId(params.duneId);
    this.validateAmount(params.amount);

    // Get UTXOs
    const utxos = await utxoService.getUTXOs(params.fromAddress);
    const feeRate = params.feeRate || 1.0;
    
    // Select UTXOs
    const selectedUTXOs = utxoService.selectUTXOsForTransaction(
      utxos,
      0.01,
      feeRate
    );

    // Create Runestone
    const runestone = this.createRunestone('transfer', {
      duneId: params.duneId,
      amount: params.amount,
    });

    // Build transaction
    const tx = new bitcoin.Transaction();
    tx.version = 1;

    // Add inputs
    let totalInput = 0;
    for (const utxo of selectedUTXOs) {
      tx.addInput(
        Buffer.from(utxo.txid, 'hex').reverse(),
        utxo.vout
      );
      totalInput += utxo.amount;
    }

    // Add OP_RETURN output with Runestone
    const opReturnScript = bitcoin.script.compile([
      bitcoin.opcodes.OP_RETURN,
      runestone,
    ]);
    tx.addOutput(opReturnScript, BigInt(0));

    // Add output to recipient
    tx.addOutput(
      bitcoin.address.toOutputScript(params.toAddress, DOGECOIN_NETWORK),
      BigInt(Math.floor(0.001 * 100000000)) // Nominal amount
    );

    // Add change output
    const txSize = tx.byteLength() / 1000;
    const fee = feeRate * txSize;
    const change = totalInput - 0.001 - fee;

    if (change > 0.001) {
      tx.addOutput(
        bitcoin.address.toOutputScript(params.fromAddress, DOGECOIN_NETWORK),
        BigInt(Math.floor(change * 100000000))
      );
    }

    return {
      tx: tx.toHex(),
      txid: tx.getId(),
      fee,
    };
  }

  /**
   * Estimate Dune operation fee
   */
  static estimateFee(operation: 'etch' | 'mint' | 'transfer', feeRate: number = 1.0): number {
    // Dunes operations are OP_RETURN transactions
    // Sizes:
    // - Etch: ~300 bytes (name, symbol, params)
    // - Mint: ~250 bytes (ID + amount)
    // - Transfer: ~250 bytes (ID + amount + recipient)
    
    let txSize = 0;
    switch (operation) {
      case 'etch':
        txSize = 0.3; // KB
        break;
      case 'mint':
      case 'transfer':
        txSize = 0.25; // KB
        break;
    }

    return feeRate * txSize;
  }

  /**
   * Parse Dune ID
   */
  static parseDuneId(duneId: string): { block: number; index: number } | null {
    if (!/^\d+:\d+$/.test(duneId)) {
      return null;
    }
    
    const [block, index] = duneId.split(':').map((n) => parseInt(n, 10));
    return { block, index };
  }

  /**
   * Format Dune amount with decimals
   */
  static formatAmount(rawAmount: string, divisibility: number): string {
    const amount = BigInt(rawAmount);
    const divisor = BigInt(10 ** divisibility);
    
    const integerPart = amount / divisor;
    const fractionalPart = amount % divisor;
    
    if (fractionalPart === 0n) {
      return integerPart.toString();
    }
    
    const fractionalStr = fractionalPart.toString().padStart(divisibility, '0');
    return `${integerPart}.${fractionalStr}`;
  }

  /**
   * Parse Dune amount with decimals
   */
  static parseAmount(formattedAmount: string, divisibility: number): string {
    const parts = formattedAmount.split('.');
    const integerPart = BigInt(parts[0] || '0');
    const fractionalPart = parts[1] || '';
    
    const fractionalPadded = fractionalPart.padEnd(divisibility, '0');
    const fractionalBigInt = BigInt(fractionalPadded);
    
    const multiplier = BigInt(10 ** divisibility);
    const total = integerPart * multiplier + fractionalBigInt;
    
    return total.toString();
  }
}
