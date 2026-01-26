/**
 * Merkle Tree Validator for SPV Proof Verification
 * 
 * Implements Merkle proof verification to confirm that a transaction
 * is included in a block without downloading the entire block.
 */

/**
 * Calculate SHA-256 hash twice (as used in Bitcoin/Dogecoin)
 */
async function doubleSha256(data: Uint8Array): Promise<Uint8Array> {
  const hash1 = await crypto.subtle.digest('SHA-256', data);
  const hash2 = await crypto.subtle.digest('SHA-256', hash1);
  return new Uint8Array(hash2);
}

/**
 * Convert hex string to Uint8Array
 */
function hexToBytes(hex: string): Uint8Array {
  // Remove 0x prefix if present
  hex = hex.replace(/^0x/, '');
  
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Convert Uint8Array to hex string
 */
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Reverse bytes (Bitcoin/Dogecoin uses little-endian)
 */
function reverseBytes(bytes: Uint8Array): Uint8Array {
  return new Uint8Array(bytes).reverse();
}

/**
 * Combine two hashes as nodes in Merkle tree
 */
async function combineHashes(left: Uint8Array, right: Uint8Array): Promise<Uint8Array> {
  const combined = new Uint8Array(left.length + right.length);
  combined.set(left);
  combined.set(right, left.length);
  return await doubleSha256(combined);
}

/**
 * Merkle proof interface
 * Contains the sibling hashes needed to reconstruct path to root
 */
export interface MerkleProof {
  txid: string;
  blockHash: string;
  merkleRoot: string;
  hashes: string[]; // Sibling hashes in the path
  flags: number; // Bit flags indicating left/right positions
}

/**
 * Verify a Merkle proof for a transaction
 * 
 * @param txid - Transaction ID to verify
 * @param merkleRoot - Merkle root from block header
 * @param proof - Array of sibling hashes from leaf to root
 * @param indices - Array of 0/1 indicating if hash is left (0) or right (1) sibling
 * @returns true if proof is valid
 */
export async function verifyMerkleProof(
  txid: string,
  merkleRoot: string,
  proof: string[],
  indices: number[]
): Promise<boolean> {
  try {
    if (proof.length !== indices.length) {
      console.error('Proof and indices length mismatch');
      return false;
    }

    // Start with the transaction hash (little-endian)
    let currentHash = reverseBytes(hexToBytes(txid));

    // Climb the tree using the proof
    for (let i = 0; i < proof.length; i++) {
      const siblingHash = reverseBytes(hexToBytes(proof[i]));
      
      // Combine hashes based on index (0 = left, 1 = right)
      if (indices[i] === 0) {
        // Current hash is on the left
        currentHash = await combineHashes(currentHash, siblingHash);
      } else {
        // Current hash is on the right
        currentHash = await combineHashes(siblingHash, currentHash);
      }
    }

    // Compare with the merkle root from block header
    const calculatedRoot = bytesToHex(reverseBytes(currentHash));
    return calculatedRoot.toLowerCase() === merkleRoot.toLowerCase();
  } catch (error) {
    console.error('Error verifying Merkle proof:', error);
    return false;
  }
}

/**
 * Build a Merkle tree from a list of transaction IDs
 * Used for testing and understanding the structure
 */
export async function buildMerkleTree(txids: string[]): Promise<string> {
  if (txids.length === 0) {
    throw new Error('Cannot build Merkle tree from empty transaction list');
  }

  // Convert all txids to bytes (little-endian)
  let currentLevel = txids.map(txid => reverseBytes(hexToBytes(txid)));

  // Build tree level by level
  while (currentLevel.length > 1) {
    const nextLevel: Uint8Array[] = [];

    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i];
      let right: Uint8Array;

      if (i + 1 < currentLevel.length) {
        right = currentLevel[i + 1];
      } else {
        // If odd number of elements, duplicate the last one
        right = left;
      }

      const combined = await combineHashes(left, right);
      nextLevel.push(combined);
    }

    currentLevel = nextLevel;
  }

  // Return the root (back to big-endian hex)
  return bytesToHex(reverseBytes(currentLevel[0]));
}

/**
 * Generate a Merkle proof for a transaction at given index
 * 
 * @param txids - All transaction IDs in the block
 * @param txIndex - Index of the transaction to prove
 * @returns Merkle proof (sibling hashes and indices)
 */
export async function generateMerkleProof(
  txids: string[],
  txIndex: number
): Promise<{ proof: string[]; indices: number[] }> {
  if (txIndex < 0 || txIndex >= txids.length) {
    throw new Error('Transaction index out of range');
  }

  const proof: string[] = [];
  const indices: number[] = [];

  // Convert all txids to bytes (little-endian)
  let currentLevel = txids.map(txid => reverseBytes(hexToBytes(txid)));
  let currentIndex = txIndex;

  while (currentLevel.length > 1) {
    const nextLevel: Uint8Array[] = [];

    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i];
      let right: Uint8Array;

      if (i + 1 < currentLevel.length) {
        right = currentLevel[i + 1];
      } else {
        right = left;
      }

      // If current index is in this pair, add sibling to proof
      if (i === currentIndex) {
        // Current is left, add right sibling
        proof.push(bytesToHex(reverseBytes(right)));
        indices.push(0); // 0 means current is left
        currentIndex = Math.floor(i / 2);
      } else if (i + 1 === currentIndex) {
        // Current is right, add left sibling
        proof.push(bytesToHex(reverseBytes(left)));
        indices.push(1); // 1 means current is right
        currentIndex = Math.floor(i / 2);
      } else if (i < currentIndex && currentIndex < i + 2) {
        currentIndex = Math.floor(i / 2);
      }

      const combined = await combineHashes(left, right);
      nextLevel.push(combined);
    }

    currentLevel = nextLevel;
  }

  return { proof, indices };
}

/**
 * Verify that a transaction exists in a block using its Merkle proof
 * This is the main SPV verification function
 */
export async function verifySPVTransaction(
  txid: string,
  blockMerkleRoot: string,
  merkleProof: MerkleProof
): Promise<boolean> {
  try {
    // Basic validation
    if (!txid || !blockMerkleRoot || !merkleProof) {
      return false;
    }

    if (txid !== merkleProof.txid) {
      console.error('Transaction ID mismatch');
      return false;
    }

    if (blockMerkleRoot !== merkleProof.merkleRoot) {
      console.error('Merkle root mismatch');
      return false;
    }

    // Extract indices from flags
    const indices: number[] = [];
    for (let i = 0; i < merkleProof.hashes.length; i++) {
      indices.push((merkleProof.flags >> i) & 1);
    }

    // Verify the proof
    return await verifyMerkleProof(txid, blockMerkleRoot, merkleProof.hashes, indices);
  } catch (error) {
    console.error('Error verifying SPV transaction:', error);
    return false;
  }
}

/**
 * Calculate Merkle root from transaction list
 * Used for validating block headers
 */
export async function calculateMerkleRoot(txids: string[]): Promise<string> {
  return await buildMerkleTree(txids);
}
