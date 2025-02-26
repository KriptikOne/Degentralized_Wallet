/**
 * A simple, lightweight vector similarity search implementation for DogeSeekAI
 * This allows finding similar content without external API dependencies
 */

// Interface for vector entry with content and embedding
interface VectorEntry {
  content: string;
  embedding: number[];
}

// Knowledge base of pre-embedded content
export const knowledgeBase: VectorEntry[] = [
  // DRC-20 Tokens
  {
    content: `DRC-20 is a token standard on the Dogecoin blockchain, similar to BRC-20 on Bitcoin. 
    It allows for the creation of fungible tokens through inscriptions. Each DRC-20 token has 
    a unique ticker name, a maximum supply, and a mint limit. The tokens are stored in inscription 
    UTXOs, which are special transaction outputs containing token data. DRC-20 tokens can be used 
    for various purposes including community building, projects, rewards, and more.`,
    embedding: [0.42, 0.18, 0.72, 0.38, 0.22, 0.59, 0.82, 0.11, 0.31, 0.55]
  },
  {
    content: `To create a DRC-20 token, you first need to go to the Tokens page and click on 'Deploy DRC-20'. 
    Then set the ticker name (which must be unique), the maximum supply (total tokens that can ever exist), 
    and the mint limit (maximum amount per mint transaction). After paying a small network fee, 
    your token will be deployed. Remember that tokens need to be minted after deployment.`,
    embedding: [0.38, 0.24, 0.68, 0.41, 0.19, 0.61, 0.78, 0.15, 0.28, 0.52]
  },
  {
    content: `Minting DRC-20 tokens involves going to the Tokens page and clicking on 'Mint DRC-20'. 
    You then enter the token ticker and the amount you want to mint, which must be less than the 
    mint limit. After confirming the transaction, the tokens will be created in your wallet.`,
    embedding: [0.35, 0.29, 0.65, 0.45, 0.25, 0.55, 0.75, 0.19, 0.32, 0.48]
  },
  {
    content: `Sending DRC-20 tokens is straightforward. Go to the Tokens page and click on 'Send DRC-20'. 
    Enter the token ticker, the amount you want to send, the recipient's address, and the UTXO. 
    Make sure to double-check all information before confirming the transaction, as it cannot be reversed.`,
    embedding: [0.31, 0.33, 0.62, 0.48, 0.28, 0.51, 0.72, 0.22, 0.35, 0.45]
  },

  // Dunes
  {
    content: `Dunes are an advanced token system on the Dogecoin blockchain, different from DRC-20. 
    They create customizable token environments with features like divisibility (decimal places), 
    premine (creator allocation), height/offset settings, and mint controls. Each DUNE is a separate 
    ecosystem with its own name, which must be in ALL CAPS. Dunes support open or fixed supply, 
    and transfer/split operations.`,
    embedding: [0.45, 0.15, 0.75, 0.35, 0.25, 0.62, 0.85, 0.08, 0.28, 0.58]
  },
  {
    content: `To deploy a Dune, go to the Dunes page and click on 'Deploy Dune'. Enter a unique 
    DUNE NAME in ALL CAPS and configure settings like divisibility, premine amount, and whether to 
    enable turbo and open mint. After paying a network fee, your Dune will be deployed.`,
    embedding: [0.48, 0.12, 0.78, 0.32, 0.28, 0.65, 0.88, 0.05, 0.25, 0.61]
  },
  {
    content: `Minting Dunes involves going to the Dunes page and using the 'Mint Dune' section. 
    Enter the dune name, the amount you want to mint, and the destination address. 
    After confirming the transaction, your Dunes will be minted.`,
    embedding: [0.41, 0.21, 0.71, 0.39, 0.21, 0.58, 0.81, 0.12, 0.32, 0.54]
  },
  {
    content: `Dune settings are important for customization. Divisibility (0-8) determines the decimal 
    places allowed. Premine is the amount the creator gets at launch. Height/Offset determines when 
    mining starts. Turbo enables faster processing if enabled. Open Mint allows anyone to mint if enabled.`,
    embedding: [0.49, 0.11, 0.79, 0.31, 0.29, 0.66, 0.89, 0.04, 0.24, 0.62]
  },

  // Inscriptions/Doginals
  {
    content: `Doginals are digital artifacts on the Dogecoin blockchain, similar to Bitcoin's Ordinals. 
    Inscriptions embed data (images, text, JSON) directly into the blockchain, making them permanent 
    and immutable. Each inscription has a unique ID and can be transferred between wallets. 
    Common uses include digital art, collectibles, event tickets, and metadata for DRC-20 tokens.`,
    embedding: [0.39, 0.23, 0.69, 0.40, 0.20, 0.60, 0.79, 0.14, 0.29, 0.53]
  },
  {
    content: `To inscribe a Doginal, go to the Inscriptions page and click on the 'Inscribe' button. 
    Upload a file or drop it in the box, set the recipient address, choose the network fee, and click Inscribe.`,
    embedding: [0.36, 0.28, 0.66, 0.44, 0.24, 0.56, 0.76, 0.18, 0.31, 0.49]
  },
  {
    content: `Doginals have size limitations. It's recommended to keep inscriptions under 100KB for best results. 
    Larger files cost more fees and may split across multiple inscriptions. Text inscriptions are the smallest 
    and cheapest. Image inscriptions work best as optimized SVG, WebP, or small PNG/JPEG.`,
    embedding: [0.32, 0.32, 0.63, 0.47, 0.27, 0.52, 0.73, 0.21, 0.34, 0.46]
  },

  // MetaMask Integration
  {
    content: `Degentralized Wallet uses MetaMask Snap technology for integration. To connect, click on 
    'Connect MetaMask Snap' from the dropdown menu and approve the connection in MetaMask. This allows 
    you to access Dogecoin features through the familiar MetaMask interface. Snap technology enables 
    non-Ethereum chains to work with MetaMask, and Kobosu is a special Dogecoin implementation.`,
    embedding: [0.44, 0.16, 0.74, 0.36, 0.24, 0.61, 0.84, 0.09, 0.30, 0.57]
  },

  // Wallet Operations
  {
    content: `To create a new wallet, click on the 'Create Wallet' button on the home page. 
    Follow the steps to generate a new address and make sure to save your seed phrase somewhere 
    secure. Never share your seed phrase with anyone.`,
    embedding: [0.30, 0.34, 0.61, 0.49, 0.29, 0.50, 0.71, 0.23, 0.36, 0.44]
  },
  {
    content: `To import an existing wallet, use the 'Import Wallet' option. You will need 
    your seed phrase or private key. Make sure you're on the correct site before inputting 
    sensitive information and never share your private data with strangers.`,
    embedding: [0.40, 0.22, 0.70, 0.38, 0.20, 0.59, 0.80, 0.13, 0.30, 0.54]
  },

  // UTXO Explanation
  {
    content: `UTXO stands for 'Unspent Transaction Output'. When you receive Dogecoin, tokens, 
    or inscriptions, they are stored in UTXOs, which are like digital envelopes of value. 
    Each UTXO has a specific amount and owner. When sending, entire UTXOs are used as input, 
    creating new UTXOs as outputs. For DRC-20 and inscriptions, specific UTXOs hold specific assets.`,
    embedding: [0.33, 0.31, 0.64, 0.46, 0.26, 0.53, 0.74, 0.20, 0.33, 0.47]
  }
];

/**
 * Calculates cosine similarity between two vectors
 * @param vec1 First vector
 * @param vec2 Second vector
 * @returns Similarity score between 0 and 1
 */
function cosineSimilarity(vec1: number[], vec2: number[]): number {
  if (vec1.length !== vec2.length) {
    throw new Error('Vectors must have the same length');
  }
  
  let dotProduct = 0;
  let mag1 = 0;
  let mag2 = 0;
  
  for (let i = 0; i < vec1.length; i++) {
    dotProduct += vec1[i] * vec2[i];
    mag1 += vec1[i] * vec1[i];
    mag2 += vec2[i] * vec2[i];
  }
  
  mag1 = Math.sqrt(mag1);
  mag2 = Math.sqrt(mag2);
  
  if (mag1 === 0 || mag2 === 0) return 0;
  
  return dotProduct / (mag1 * mag2);
}

/**
 * Creates a simple embedding for text by hashing words to vector dimensions
 * This is a simplified approach that doesn't require external APIs
 * @param text Input text
 * @returns Vector embedding
 */
export function createSimpleEmbedding(text: string): number[] {
  const dimensions = 10; // Same as knowledgeBase embeddings
  const embedding = new Array(dimensions).fill(0);
  const words = text.toLowerCase().split(/\W+/).filter(w => w.length > 0);
  
  // Simple hash function to distribute words across dimensions
  for (const word of words) {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = ((hash << 5) - hash) + word.charCodeAt(i);
      hash = hash & hash; // Convert to 32bit integer
    }
    const dimension = Math.abs(hash) % dimensions;
    embedding[dimension] += 1;
  }
  
  // Normalize vector
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  if (magnitude > 0) {
    for (let i = 0; i < dimensions; i++) {
      embedding[i] /= magnitude;
    }
  }
  
  return embedding;
}

/**
 * Finds the most relevant content based on input query
 * @param query User input text
 * @param threshold Minimum similarity score to consider (0-1)
 * @returns Content of the most similar entry or null if none above threshold
 */
export function findMostRelevantContent(query: string, threshold = 0.5): string | null {
  const queryEmbedding = createSimpleEmbedding(query);
  let bestScore = 0;
  let bestContent: string | null = null;
  
  // Find most similar entry
  for (const entry of knowledgeBase) {
    const similarity = cosineSimilarity(queryEmbedding, entry.embedding);
    if (similarity > bestScore && similarity >= threshold) {
      bestScore = similarity;
      bestContent = entry.content;
    }
  }
  
  return bestContent;
}

/**
 * Formats detailed information into Doge-speak style
 * @param content Raw information content
 * @returns Doge-styled response
 */
export function formatDogeResponse(content: string | null): string {
  if (!content) return "Much confusion! Very uncertainty! I don't have specific information on that topic. Wow!";
  
  // Convert formal text to Doge-speak
  let dogeResponse = content
    .replace(/\.\s+/g, "! Very wow! ")
    .replace(/,\s+/g, "! ");
  
  // Add Doge expressions
  const dogeExpressions = [
    "Such knowledge!", 
    "Much information!", 
    "Very detail!", 
    "Wow!", 
    "So crypto!"
  ];
  
  const randomExpression = () => dogeExpressions[Math.floor(Math.random() * dogeExpressions.length)];
  
  // Insert random Doge expressions
  dogeResponse = `${randomExpression()} ${dogeResponse} ${randomExpression()}`;
  
  return dogeResponse;
}