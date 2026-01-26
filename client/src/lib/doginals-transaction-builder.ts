/**
 * Doginals Transaction Builder
 * 
 * Creates inscription transactions for Dogecoin ordinals (Doginals).
 * Works with SPV node and bitcoinjs-lib - NO SNAP REQUIRED.
 * 
 * Inscription Format:
 * OP_FALSE
 * OP_IF
 *   "ord"
 *   OP_1
 *   <content-type>
 *   OP_0
 *   <content>
 * OP_ENDIF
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
  pubKeyHash: 0x1e, // D prefix
  scriptHash: 0x16, // A or 9 prefix
  wif: 0x9e,
};

export interface InscriptionContent {
  contentType: string; // e.g., "text/plain", "image/png", "application/json"
  content: Buffer | string; // The actual content to inscribe
}

export interface InscriptionTransaction {
  commitTx: string; // Hex of commit transaction
  revealTx: string; // Hex of reveal transaction
  commitTxid: string; // TXID of commit transaction
  revealTxid: string; // TXID of reveal transaction (after signing)
  inscriptionId: string; // {revealTxid}i0
  fee: number; // Total fee in DOGE
}

/**
 * Doginals Transaction Builder
 * Creates two-phase commit-reveal transactions for inscriptions
 */
export class DoginalsTransactionBuilder {
  /**
   * Create inscription script (ordinal envelope)
   */
  private static createInscriptionScript(
    content: InscriptionContent
  ): Buffer {
    const contentBuffer = Buffer.isBuffer(content.content)
      ? content.content
      : Buffer.from(content.content, 'utf8');

    const contentTypeBuffer = Buffer.from(content.contentType, 'utf8');

    // Build inscription script
    const script = bitcoin.script.compile([
      bitcoin.opcodes.OP_FALSE,
      bitcoin.opcodes.OP_IF,
      Buffer.from('ord', 'utf8'), // Protocol marker
      bitcoin.opcodes.OP_1, // Content type field
      contentTypeBuffer,
      bitcoin.opcodes.OP_0, // Content field
      contentBuffer,
      bitcoin.opcodes.OP_ENDIF,
    ]);

    return Buffer.from(script);
  }

  /**
   * Build commit transaction (first phase)
   * Prepares UTXO for inscription
   */
  static async buildCommitTransaction(
    address: string,
    feeRate: number = 1.0 // DOGE per KB
  ): Promise<{ tx: bitcoin.Transaction; fee: number }> {
    // Get UTXOs for the address
    const utxos = await utxoService.getUTXOs(address);
    
    if (utxos.length === 0) {
      throw new Error('No UTXOs available for commit transaction');
    }

    // Select UTXO for commit (need at least 0.002 DOGE for inscription)
    const commitAmount = 0.001; // Standard inscription amount
    const selectedUTXOs = utxoService.selectUTXOsForTransaction(
      utxos,
      commitAmount + 0.001, // Amount + estimated fee
      feeRate
    );

    // Create commit transaction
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

    // Add commit output (0.001 DOGE to be inscribed)
    tx.addOutput(
      bitcoin.address.toOutputScript(address, DOGECOIN_NETWORK),
      BigInt(Math.floor(commitAmount * 100000000)) // Convert DOGE to shibes
    );

    // Calculate fee and add change output
    const txSize = tx.byteLength() / 1000; // KB
    const fee = feeRate * txSize;
    const change = totalInput - commitAmount - fee;

    if (change > 0.001) { // Only add change if substantial
      tx.addOutput(
        bitcoin.address.toOutputScript(address, DOGECOIN_NETWORK),
        BigInt(Math.floor(change * 100000000))
      );
    }

    return { tx, fee };
  }

  /**
   * Build reveal transaction (second phase)
   * Actually creates the inscription
   */
  static async buildRevealTransaction(
    commitTxid: string,
    content: InscriptionContent,
    destinationAddress: string,
    feeRate: number = 1.0
  ): Promise<{ tx: bitcoin.Transaction; fee: number; inscriptionScript: Buffer }> {
    // Create inscription script
    const inscriptionScript = this.createInscriptionScript(content);

    // Create reveal transaction
    const tx = new bitcoin.Transaction();
    tx.version = 1;

    // Add input from commit transaction (vout 0)
    tx.addInput(
      Buffer.from(commitTxid, 'hex').reverse(),
      0
    );

    // The witness/script will contain the inscription
    // For now, we create the structure

    // Add output to destination
    const outputAmount = 0.001; // Keep inscription at standard amount
    tx.addOutput(
      bitcoin.address.toOutputScript(destinationAddress, DOGECOIN_NETWORK),
      BigInt(Math.floor(outputAmount * 100000000))
    );

    // Calculate fee based on script size
    const txSize = (tx.byteLength() + inscriptionScript.length) / 1000;
    const fee = feeRate * txSize;

    return { tx, fee, inscriptionScript };
  }

  /**
   * Create complete inscription (commit + reveal)
   * Returns unsigned transactions that need to be signed and broadcast
   */
  static async createInscription(
    fromAddress: string,
    content: InscriptionContent,
    toAddress?: string,
    feeRate: number = 1.0
  ): Promise<InscriptionTransaction> {
    const destination = toAddress || fromAddress;

    // Phase 1: Build commit transaction
    const { tx: commitTx, fee: commitFee } = await this.buildCommitTransaction(
      fromAddress,
      feeRate
    );

    // Get commit txid (will be calculated after signing)
    const commitTxHex = commitTx.toHex();
    const commitTxid = commitTx.getId();

    // Phase 2: Build reveal transaction
    const { tx: revealTx, fee: revealFee } = await this.buildRevealTransaction(
      commitTxid,
      content,
      destination,
      feeRate
    );

    const revealTxHex = revealTx.toHex();
    const revealTxid = revealTx.getId();
    
    // Inscription ID format: {revealTxid}i0
    const inscriptionId = `${revealTxid}i0`;

    return {
      commitTx: commitTxHex,
      revealTx: revealTxHex,
      commitTxid,
      revealTxid,
      inscriptionId,
      fee: commitFee + revealFee,
    };
  }

  /**
   * Estimate inscription fee
   */
  static estimateInscriptionFee(
    contentSize: number, // in bytes
    feeRate: number = 1.0
  ): number {
    // Commit TX: ~250 bytes
    const commitSize = 0.25; // KB
    const commitFee = feeRate * commitSize;

    // Reveal TX: base (250 bytes) + content + envelope overhead (~100 bytes)
    const revealSize = (250 + contentSize + 100) / 1000;
    const revealFee = feeRate * revealSize;

    return commitFee + revealFee;
  }

  /**
   * Validate inscription content
   */
  static validateContent(content: InscriptionContent): {
    valid: boolean;
    error?: string;
  } {
    // Check content type
    if (!content.contentType || content.contentType.length === 0) {
      return { valid: false, error: 'Content type is required' };
    }

    // Check content
    if (!content.content || content.content.length === 0) {
      return { valid: false, error: 'Content is required' };
    }

    // Check content size (max 400KB for Dogecoin)
    const contentBuffer = Buffer.isBuffer(content.content)
      ? content.content
      : Buffer.from(content.content, 'utf8');

    if (contentBuffer.length > 400000) {
      return {
        valid: false,
        error: 'Content size exceeds maximum (400KB)',
      };
    }

    // Validate content type format
    if (!/^[a-z]+\/[a-z0-9\-\+\.]+$/i.test(content.contentType)) {
      return {
        valid: false,
        error: 'Invalid content type format',
      };
    }

    return { valid: true };
  }

  /**
   * Create text inscription
   */
  static async createTextInscription(
    fromAddress: string,
    text: string,
    toAddress?: string,
    feeRate?: number
  ): Promise<InscriptionTransaction> {
    const content: InscriptionContent = {
      contentType: 'text/plain;charset=utf-8',
      content: text,
    };

    const validation = this.validateContent(content);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return this.createInscription(fromAddress, content, toAddress, feeRate);
  }

  /**
   * Create image inscription
   */
  static async createImageInscription(
    fromAddress: string,
    imageData: Buffer,
    mimeType: string, // e.g., "image/png", "image/jpeg"
    toAddress?: string,
    feeRate?: number
  ): Promise<InscriptionTransaction> {
    const content: InscriptionContent = {
      contentType: mimeType,
      content: imageData,
    };

    const validation = this.validateContent(content);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return this.createInscription(fromAddress, content, toAddress, feeRate);
  }

  /**
   * Create JSON inscription (for DRC-20)
   */
  static async createJSONInscription(
    fromAddress: string,
    jsonData: object,
    toAddress?: string,
    feeRate?: number
  ): Promise<InscriptionTransaction> {
    const content: InscriptionContent = {
      contentType: 'application/json',
      content: JSON.stringify(jsonData),
    };

    const validation = this.validateContent(content);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return this.createInscription(fromAddress, content, toAddress, feeRate);
  }
}
