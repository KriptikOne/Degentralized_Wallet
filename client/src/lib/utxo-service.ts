/**
 * UTXO Management Service
 * Handles Unspent Transaction Outputs (UTXOs) for advanced wallet management
 */

export interface UTXO {
  txid: string;
  vout: number;
  address: string;
  scriptPubKey: string;
  amount: number; // in DOGE
  confirmations: number;
  spendable: boolean;
  solvable: boolean;
  safe: boolean;
  label?: string;
  locked?: boolean;
  inscription?: {
    id: string;
    content_type: string;
  };
}

export interface UTXOStats {
  totalUTXOs: number;
  spendableUTXOs: number;
  lockedUTXOs: number;
  inscriptionUTXOs: number;
  totalValue: number; // in DOGE
  spendableValue: number;
  averageUTXOSize: number;
  dustUTXOs: number; // UTXOs below dust threshold
}

const DUST_THRESHOLD = 0.001; // 0.001 DOGE (100,000 satoshis)

class UTXOService {
  /**
   * Fetch all UTXOs for an address
   */
  async getUTXOs(address: string): Promise<UTXO[]> {
    try {
      console.log(`Fetching UTXOs for address: ${address}`);
      
      const response = await fetch(`/api/blockchain/address/${address}/utxos`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.utxos && Array.isArray(data.utxos)) {
        console.log(`Retrieved ${data.utxos.length} UTXOs`);
        return data.utxos;
      }
      
      return [];
    } catch (error) {
      console.error('Failed to fetch UTXOs:', error);
      return [];
    }
  }

  /**
   * Calculate statistics about UTXOs
   */
  calculateStats(utxos: UTXO[]): UTXOStats {
    const spendableUTXOs = utxos.filter(u => u.spendable && !u.locked && !u.inscription);
    const lockedUTXOs = utxos.filter(u => u.locked);
    const inscriptionUTXOs = utxos.filter(u => u.inscription);
    const dustUTXOs = utxos.filter(u => u.amount < DUST_THRESHOLD);
    
    const totalValue = utxos.reduce((sum, u) => sum + u.amount, 0);
    const spendableValue = spendableUTXOs.reduce((sum, u) => sum + u.amount, 0);
    const averageUTXOSize = utxos.length > 0 ? totalValue / utxos.length : 0;
    
    return {
      totalUTXOs: utxos.length,
      spendableUTXOs: spendableUTXOs.length,
      lockedUTXOs: lockedUTXOs.length,
      inscriptionUTXOs: inscriptionUTXOs.length,
      totalValue,
      spendableValue,
      averageUTXOSize,
      dustUTXOs: dustUTXOs.length,
    };
  }

  /**
   * Select optimal UTXOs for a transaction
   * Uses Coin Selection algorithm (Branch and Bound)
   */
  selectUTXOsForTransaction(
    utxos: UTXO[],
    targetAmount: number,
    feeRate: number = 0.01 // DOGE per KB
  ): UTXO[] {
    // Filter only spendable UTXOs
    const available = utxos.filter(u => u.spendable && !u.locked && !u.inscription);
    
    if (available.length === 0) {
      throw new Error('No spendable UTXOs available');
    }
    
    // Sort by amount (descending) for greedy algorithm
    const sorted = available.sort((a, b) => b.amount - a.amount);
    
    let selected: UTXO[] = [];
    let selectedValue = 0;
    
    // Estimate transaction size (simplified)
    // Formula: 180 * inputs + 34 * outputs + 10 + overhead
    const estimateTxSize = (numInputs: number) => {
      return (180 * numInputs + 34 * 2 + 10) / 1000; // in KB
    };
    
    // Greedy coin selection
    for (const utxo of sorted) {
      selected.push(utxo);
      selectedValue += utxo.amount;
      
      const estimatedFee = feeRate * estimateTxSize(selected.length);
      const requiredAmount = targetAmount + estimatedFee;
      
      if (selectedValue >= requiredAmount) {
        return selected;
      }
    }
    
    throw new Error(`Insufficient balance. Need ${targetAmount} DOGE, have ${selectedValue} DOGE`);
  }

  /**
   * Create a consolidation transaction (combine multiple UTXOs into one)
   */
  async consolidateUTXOs(
    utxos: UTXO[],
    destinationAddress: string,
    feeRate: number = 0.01
  ): Promise<{ txid: string; fee: number }> {
    try {
      console.log(`Consolidating ${utxos.length} UTXOs`);
      
      const response = await fetch('/api/blockchain/utxos/consolidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          utxos: utxos.map(u => ({ txid: u.txid, vout: u.vout })),
          destination: destinationAddress,
          feeRate,
        }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to consolidate UTXOs:', error);
      throw error;
    }
  }

  /**
   * Lock/unlock UTXO (prevent spending)
   */
  lockUTXO(txid: string, vout: number): void {
    const key = `utxo_lock_${txid}_${vout}`;
    localStorage.setItem(key, 'true');
    console.log(`Locked UTXO: ${txid}:${vout}`);
  }

  unlockUTXO(txid: string, vout: number): void {
    const key = `utxo_lock_${txid}_${vout}`;
    localStorage.removeItem(key);
    console.log(`Unlocked UTXO: ${txid}:${vout}`);
  }

  isUTXOLocked(txid: string, vout: number): boolean {
    const key = `utxo_lock_${txid}_${vout}`;
    return localStorage.getItem(key) === 'true';
  }

  /**
   * Get UTXOs with lock status
   */
  async getUTXOsWithLockStatus(address: string): Promise<UTXO[]> {
    const utxos = await this.getUTXOs(address);
    
    return utxos.map(utxo => ({
      ...utxo,
      locked: this.isUTXOLocked(utxo.txid, utxo.vout),
    }));
  }

  /**
   * Export UTXOs to JSON
   */
  exportUTXOs(utxos: UTXO[]): string {
    return JSON.stringify(utxos, null, 2);
  }

  /**
   * Download UTXOs as file
   */
  downloadUTXOs(utxos: UTXO[], address: string): void {
    const json = this.exportUTXOs(utxos);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `utxos_${address.substring(0, 8)}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Identify dust UTXOs
   */
  getDustUTXOs(utxos: UTXO[]): UTXO[] {
    return utxos.filter(u => u.amount < DUST_THRESHOLD);
  }

  /**
   * Get recommended consolidation
   */
  getConsolidationRecommendation(utxos: UTXO[]): {
    shouldConsolidate: boolean;
    reason: string;
    estimatedSavings: number;
  } {
    const spendable = utxos.filter(u => u.spendable && !u.locked && !u.inscription);
    const dust = this.getDustUTXOs(spendable);
    
    // Recommend consolidation if:
    // 1. More than 100 UTXOs
    // 2. More than 10 dust UTXOs
    // 3. Average UTXO size is very small
    
    const stats = this.calculateStats(utxos);
    
    if (spendable.length > 100) {
      return {
        shouldConsolidate: true,
        reason: `You have ${spendable.length} UTXOs. Consolidating will reduce future transaction fees.`,
        estimatedSavings: spendable.length * 0.00001, // Rough estimate
      };
    }
    
    if (dust.length > 10) {
      return {
        shouldConsolidate: true,
        reason: `You have ${dust.length} dust UTXOs (< ${DUST_THRESHOLD} DOGE). Consolidating will clean up your wallet.`,
        estimatedSavings: dust.length * 0.00001,
      };
    }
    
    if (stats.averageUTXOSize < 1) {
      return {
        shouldConsolidate: true,
        reason: `Your average UTXO size is ${stats.averageUTXOSize.toFixed(4)} DOGE. Consolidating will improve efficiency.`,
        estimatedSavings: spendable.length * 0.00001,
      };
    }
    
    return {
      shouldConsolidate: false,
      reason: 'Your UTXO set is healthy. No consolidation needed.',
      estimatedSavings: 0,
    };
  }
}

export const utxoService = new UTXOService();
