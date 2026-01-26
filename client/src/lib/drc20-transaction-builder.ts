/**
 * DRC-20 Transaction Builder
 * 
 * Creates DRC-20 token transactions (deploy, mint, transfer) using inscriptions.
 * Works with SPV node and bitcoinjs-lib - NO SNAP REQUIRED.
 * 
 * DRC-20 Protocol Format:
 * {
 *   "p": "drc-20",
 *   "op": "deploy" | "mint" | "transfer",
 *   "tick": "ABCD",
 *   "amt": "1000",
 *   ...
 * }
 */

import { DoginalsTransactionBuilder, InscriptionTransaction } from './doginals-transaction-builder';

export interface DRC20Token {
  tick: string; // 4-character uppercase ticker
  max: string; // Maximum supply
  lim?: string; // Mint limit per transaction
  dec?: string; // Decimals (0-18, default 8)
}

export interface DRC20DeployParams {
  fromAddress: string;
  tick: string;
  max: string;
  lim?: string;
  dec?: string;
  feeRate?: number;
}

export interface DRC20MintParams {
  fromAddress: string;
  tick: string;
  amt: string;
  feeRate?: number;
}

export interface DRC20TransferParams {
  fromAddress: string;
  toAddress: string;
  tick: string;
  amt: string;
  feeRate?: number;
}

/**
 * DRC-20 Transaction Builder
 * Creates DRC-20 token transactions via inscriptions
 */
export class DRC20TransactionBuilder {
  /**
   * Validate ticker format (4 uppercase characters)
   */
  private static validateTicker(tick: string): void {
    if (!tick || tick.length !== 4) {
      throw new Error('Ticker must be exactly 4 characters');
    }
    if (!/^[A-Z]{4}$/.test(tick)) {
      throw new Error('Ticker must be 4 uppercase letters (A-Z)');
    }
  }

  /**
   * Validate amount format
   */
  private static validateAmount(amt: string): void {
    if (!amt || amt.length === 0) {
      throw new Error('Amount is required');
    }
    if (!/^\d+(\.\d+)?$/.test(amt)) {
      throw new Error('Amount must be a valid number');
    }
    if (parseFloat(amt) <= 0) {
      throw new Error('Amount must be greater than 0');
    }
  }

  /**
   * Validate decimals (0-18)
   */
  private static validateDecimals(dec?: string): void {
    if (dec !== undefined) {
      const decimals = parseInt(dec, 10);
      if (isNaN(decimals) || decimals < 0 || decimals > 18) {
        throw new Error('Decimals must be between 0 and 18');
      }
    }
  }

  /**
   * Deploy DRC-20 token
   * Creates a new token with specified parameters
   */
  static async deploy(params: DRC20DeployParams): Promise<InscriptionTransaction> {
    // Validate parameters
    this.validateTicker(params.tick);
    this.validateAmount(params.max);
    if (params.lim) {
      this.validateAmount(params.lim);
    }
    this.validateDecimals(params.dec);

    // Create DRC-20 deploy JSON
    const drc20Data: any = {
      p: 'drc-20',
      op: 'deploy',
      tick: params.tick,
      max: params.max,
    };

    // Add optional fields
    if (params.lim) {
      drc20Data.lim = params.lim;
    }
    if (params.dec) {
      drc20Data.dec = params.dec;
    }

    // Create inscription with DRC-20 JSON
    return DoginalsTransactionBuilder.createJSONInscription(
      params.fromAddress,
      drc20Data,
      params.fromAddress,
      params.feeRate
    );
  }

  /**
   * Mint DRC-20 tokens
   * Mints tokens to the sender's address
   */
  static async mint(params: DRC20MintParams): Promise<InscriptionTransaction> {
    // Validate parameters
    this.validateTicker(params.tick);
    this.validateAmount(params.amt);

    // Create DRC-20 mint JSON
    const drc20Data = {
      p: 'drc-20',
      op: 'mint',
      tick: params.tick,
      amt: params.amt,
    };

    // Create inscription with DRC-20 JSON
    return DoginalsTransactionBuilder.createJSONInscription(
      params.fromAddress,
      drc20Data,
      params.fromAddress,
      params.feeRate
    );
  }

  /**
   * Transfer DRC-20 tokens
   * Two-step process: 
   * 1. Inscribe transfer (creates transferable inscription)
   * 2. Send inscription UTXO to recipient
   */
  static async createTransferInscription(
    params: DRC20TransferParams
  ): Promise<InscriptionTransaction> {
    // Validate parameters
    this.validateTicker(params.tick);
    this.validateAmount(params.amt);

    // Create DRC-20 transfer JSON
    const drc20Data = {
      p: 'drc-20',
      op: 'transfer',
      tick: params.tick,
      amt: params.amt,
    };

    // Create inscription (to sender's address first)
    return DoginalsTransactionBuilder.createJSONInscription(
      params.fromAddress,
      drc20Data,
      params.fromAddress, // Transfer inscription to self first
      params.feeRate
    );
  }

  /**
   * Complete DRC-20 transfer
   * After creating transfer inscription, send the UTXO to recipient
   */
  static async completeTransfer(
    inscriptionTxid: string,
    inscriptionVout: number,
    toAddress: string,
    feeRate: number = 1.0
  ): Promise<{ tx: string; fee: number }> {
    // This would build a transaction that spends the inscription UTXO
    // and sends it to the recipient address
    // For now, return structure for future implementation
    
    throw new Error('Complete transfer implementation requires UTXO spending - integrate with existing transaction builder');
  }

  /**
   * Estimate DRC-20 operation fee
   */
  static estimateFee(operation: 'deploy' | 'mint' | 'transfer', feeRate: number = 1.0): number {
    // DRC-20 operations are JSON inscriptions
    // Sizes:
    // - Deploy: ~120 bytes JSON
    // - Mint: ~80 bytes JSON
    // - Transfer: ~90 bytes JSON
    
    let jsonSize = 0;
    switch (operation) {
      case 'deploy':
        jsonSize = 120;
        break;
      case 'mint':
        jsonSize = 80;
        break;
      case 'transfer':
        jsonSize = 90;
        break;
    }

    return DoginalsTransactionBuilder.estimateInscriptionFee(jsonSize, feeRate);
  }

  /**
   * Validate DRC-20 JSON structure
   */
  static validateDRC20JSON(json: any): { valid: boolean; error?: string } {
    // Check protocol marker
    if (json.p !== 'drc-20') {
      return { valid: false, error: 'Invalid protocol marker (must be "drc-20")' };
    }

    // Check operation
    if (!['deploy', 'mint', 'transfer'].includes(json.op)) {
      return { valid: false, error: 'Invalid operation (must be deploy, mint, or transfer)' };
    }

    // Check ticker
    try {
      this.validateTicker(json.tick);
    } catch (error: any) {
      return { valid: false, error: error.message };
    }

    // Validate based on operation
    if (json.op === 'deploy') {
      if (!json.max) {
        return { valid: false, error: 'Deploy requires max supply' };
      }
      try {
        this.validateAmount(json.max);
        if (json.lim) this.validateAmount(json.lim);
        if (json.dec) this.validateDecimals(json.dec);
      } catch (error: any) {
        return { valid: false, error: error.message };
      }
    }

    if (json.op === 'mint' || json.op === 'transfer') {
      if (!json.amt) {
        return { valid: false, error: `${json.op} requires amount` };
      }
      try {
        this.validateAmount(json.amt);
      } catch (error: any) {
        return { valid: false, error: error.message };
      }
    }

    return { valid: true };
  }

  /**
   * Parse DRC-20 inscription content
   */
  static parseDRC20Inscription(jsonString: string): {
    valid: boolean;
    data?: any;
    error?: string;
  } {
    try {
      const json = JSON.parse(jsonString);
      const validation = this.validateDRC20JSON(json);
      
      if (!validation.valid) {
        return { valid: false, error: validation.error };
      }

      return { valid: true, data: json };
    } catch (error) {
      return { valid: false, error: 'Invalid JSON format' };
    }
  }

  /**
   * Create DRC-20 operation examples
   */
  static examples = {
    deploy: {
      p: 'drc-20',
      op: 'deploy',
      tick: 'DOGE',
      max: '21000000',
      lim: '1000',
      dec: '8',
    },
    mint: {
      p: 'drc-20',
      op: 'mint',
      tick: 'DOGE',
      amt: '1000',
    },
    transfer: {
      p: 'drc-20',
      op: 'transfer',
      tick: 'DOGE',
      amt: '100',
    },
  };
}
