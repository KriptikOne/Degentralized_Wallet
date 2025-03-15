// Define keyword-based responses for the Doge Guide
interface ResponseEntry {
  keywords: string[];
  response: string;
}

export const dogeGuideResponses: ResponseEntry[] = [
  // Wallet related
  {
    keywords: ["create", "wallet", "new wallet", "setup"],
    response: "Much easy! To create new wallet, click 'Create Wallet' button on home page. Follow steps to generate new address and save your seed phrase somewhere VERY safe. Such important! Never share seed phrase with anyone!"
  },
  {
    keywords: ["import", "existing", "restore"],
    response: "Very import! To bring existing wallet, use 'Import Wallet' option. Will need your seed phrase or private key. Much security! Double check you're on correct site before inputting. No sharing private data with strangers!"
  },
  {
    keywords: ["balance", "check balance", "see coin", "my coins"],
    response: "Wow! To see your Dogecoin balance, connect wallet first, then main dashboard shows total balance. Such wealth! Very accounting! All transactions appear in history tab. Much transparency!"
  },
  {
    keywords: ["secure", "security", "protect", "safe"],
    response: "Security very important! Protect much coins! 1) Never share your seed phrase 2) Use strong password 3) Enable 2FA if available 4) Check URLs carefully - many scam sites! 5) Cold storage for big hodlings. Such safety!"
  },
  
  // DRC-20 Tokens
  {
    keywords: ["drc20", "token", "create token", "deploy"],
    response: "To create DRC-20 token: 1) Go to Tokens page 2) Click 'Deploy DRC-20' 3) Set ticker name, max supply, mint limit 4) Pay small network fee 5) Such tokens! Very creator! Remember tokens need minting after deployment. Wow!"
  },
  {
    keywords: ["what is drc20", "what is drc-20", "drc20 token", "explain drc20", "explain drc-20"],
    response: "DRC-20 is Dogecoin token standard inspired by Bitcoin's BRC-20! Uses Dogecoin blockchain for tokens through inscriptions. Each token has ticker (name), max supply (total possible), and mint limit (per transaction). Very innovation! Such utility! DRC-20 tokens stored in inscription UTXOs - special transaction outputs containing token data. Much technical! Tokens used for communities, projects, rewards, and more!"
  },
  {
    keywords: ["mint", "token mint", "minting"],
    response: "For minting: 1) Go to Tokens page 2) Click 'Mint DRC-20' 3) Enter token ticker 4) Enter amount to mint (must be less than mint limit) 5) Confirm transaction. Much supply! Very tokenomics! Minting creates actual tokens in wallet."
  },
  {
    keywords: ["send token", "transfer token", "token to friend"],
    response: "Sending tokens much easy! 1) Go to Tokens page 2) Click 'Send DRC-20' 3) Enter token ticker, amount, recipient address, and UTXO 4) Double-check all info! 5) Confirm send. Such transfer! Very share! Remember transactions cannot be reversed!"
  },
  {
    keywords: ["token limit", "max supply", "mint limit", "supply cap"],
    response: "DRC-20 tokens have two important limits: 1) Max Supply - total tokens that can ever exist (like 21M for BTC). 2) Mint Limit - maximum amount per mint transaction (prevents one address from claiming all tokens). Very fair! Much distribution! These parameters set during token deployment and cannot be changed later. Such permanent! Good tokenomics require careful planning of these numbers!"
  },
  
  // Inscriptions/Doginals
  {
    keywords: ["inscribe", "doginal", "inscription", "digital", "nft"],
    response: "Doginals are much wow! To inscribe: 1) Go to Inscriptions page 2) Click 'Inscribe' button 3) Upload file or drop file in box 4) Set recipient address 5) Choose network fee 6) Click Inscribe. Very digital! Such ownership! Small files work best!"
  },
  {
    keywords: ["what is inscription", "what is doginal", "explain inscription", "explain doginal"],
    response: "Doginals are digital artifacts on Dogecoin blockchain! Similar to Bitcoin's Ordinals but wow! Inscriptions embed data (images, text, JSON) directly into blockchain. Very permanent! Such immutable! Doginals created using special transactions that write data to chain. Each inscription has unique ID, can be transferred between wallets. Much collectible! Common uses: digital art, collectibles, event tickets, and metadata for DRC-20 tokens!"
  },
  {
    keywords: ["send inscription", "transfer inscription", "send doginal"],
    response: "To send inscription: 1) Go to Inscriptions page 2) Click 'Send' button 3) Select inscription ID 4) Enter recipient address 5) Set network fee 6) Confirm sending. Much transfer! Very gift! Double-check address always!"
  },
  {
    keywords: ["view inscription", "see doginal", "my inscriptions", "collection"],
    response: "To see your inscriptions collection: 1) Go to Inscriptions page 2) Default 'Collectibles' tab shows all your inscriptions 3) Click on any to see details. Many art! Such collection! Very digital assets!"
  },
  {
    keywords: ["inscription size", "file size", "large inscription", "inscription limit"],
    response: "Doginals have size limitations! Very efficient! Recommended to keep inscriptions under 100KB for best results. Larger files cost more fees, may split across multiple inscriptions. Such technical! Text inscriptions smallest and cheapest. Image inscriptions work best as optimized SVG, WebP, or small PNG/JPEG. Much compression! Inscription explorers may have limits on what can be displayed properly."
  },
  
  // Dunes
  {
    keywords: ["dune", "dunes", "deploy dune"],
    response: "For Dunes deployment: 1) Go to Dunes page 2) Click 'Deploy Dune' 3) Enter unique DUNE NAME in ALL CAPS 4) Configure settings like divisibility, premine amount 5) Deploy with network fee. Such innovation! Very dunes! Each dune is unique token standard!"
  },
  {
    keywords: ["what is dune", "explain dune", "dune vs drc20", "dune token"],
    response: "Dunes are advanced token system on Dogecoin! Different from DRC-20! Dunes create customizable token environments with features like: divisibility (decimal places), premine (creator allocation), height/offset settings, and mint controls. Such flexible! Each DUNE is separate ecosystem with its own name (MUST BE ALL CAPS). Dunes support open or fixed supply, transfer/split operations. Very powerful! Think of Dunes as mini-blockchains within Dogecoin - more complex but more features than DRC-20!"
  },
  {
    keywords: ["mint dune", "dunes minting"],
    response: "To mint Dunes: 1) Go to Dunes page 2) Use 'Mint Dune' section 3) Enter dune name, amount, destination 4) Confirm transaction. Much minting! Very growth! Dunes can be transferred like other assets."
  },
  {
    keywords: ["send dune", "transfer dune"],
    response: "For sending Dunes: 1) Go to Dunes page 2) Click 'Send Dune' 3) Select dune name, amount, recipient 4) Confirm transaction. Such transfer! Very sharing! Dunes work differently than DRC-20 tokens but just as wow!"
  },
  {
    keywords: ["dune settings", "divisibility", "premine", "turbo", "open mint"],
    response: "Dune settings very important! Much customize! Settings: 1) Divisibility (0-8): decimal places allowed (like 8 for 0.00000001) 2) Premine: amount creator gets at launch 3) Height/Offset: when mining starts 4) Turbo: faster processing if enabled 5) Open Mint: if anyone can mint (if disabled, only creator mints). Such control! Set correctly before deployment - cannot change later! Default values: Divisibility 8, Premine 0, Turbo enabled, Open Mint enabled."
  },
  {
    keywords: ["split dune", "combine dune", "dune fragments"],
    response: "Dunes can split! Very unique feature! Splitting creates multiple UTXOs from one DUNE holding - useful for making smaller amounts or distributing. To split: 1) Go to Dunes page 2) Use 'Split Dune' function 3) Enter dune name, original amount, and how to split 4) Confirm transaction. Much flexibility! Split dunes maintain original properties but become separate units. Can also combine split dunes back together!"
  },
  
  // Network and Transactions
  {
    keywords: ["fee", "gas", "transaction fee", "network fee"],
    response: "Network fees are payments to miners for processing transactions. Such incentive! Very economics! Higher fee = faster confirmation usually. For small transactions, standard fee works fine. For urgent, can increase fee rate. Much speed!"
  },
  {
    keywords: ["confirm", "confirmation", "transaction time", "how long"],
    response: "Dogecoin transactions typically confirm in 1-10 minutes. Such speed! Very efficient! Factors affecting time: 1) Network congestion 2) Fee paid 3) Transaction size. Can check transaction status using block explorer. Patience is wow!"
  },
  {
    keywords: ["block", "blockchain", "explorer"],
    response: "Block explorers let you track any transaction on Dogecoin blockchain. Very transparent! Much verify! Popular explorers: SoChain, Blockchair, and DogeChain.info. Just paste transaction ID (TXID) to check status. Such useful tools!"
  },
  {
    keywords: ["utxo", "what is utxo", "explain utxo"],
    response: "UTXO is 'Unspent Transaction Output' - very important concept! When receive Dogecoin, tokens, or inscriptions, they live in UTXOs. Like digital envelopes of value! Each UTXO has specific amount and owner. When sending, entire UTXOs used as input, creating new UTXOs as outputs. Much technical! For DRC-20 and inscriptions, specific UTXOs hold specific assets. Very precise! Sometimes need to specify which UTXO to use when sending tokens."
  },
  
  // MetaMask Integration
  {
    keywords: ["metamask", "connect metamask", "snap", "kobosu"],
    response: "Degentralized Wallet uses MetaMask Snap technology! Very integration! To connect: 1) Click 'Connect MetaMask Snap' from dropdown menu 2) Approve connection in MetaMask 3) Now you can access Dogecoin features through familiar MetaMask interface! Such convenient! Snap technology allows non-Ethereum chains to work with MetaMask. Kobosu is special Dogecoin implementation. Much innovation!"
  },
  
  // General Information
  {
    keywords: ["what is dogecoin", "about doge", "explain dogecoin"],
    response: "Dogecoin is cryptocurrency based on Doge meme! Started 2013 as joke but became much popular! Used for tipping, charity, and commerce. Very community! Such friendly! Has loyal followers and cute Shiba Inu mascot. To the moon!"
  },
  {
    keywords: ["help", "how to", "tutorial", "guide"],
    response: "I can help with many things! Try asking about: 1) Creating/importing wallet 2) Sending/receiving Dogecoin 3) DRC-20 tokens 4) Doginal inscriptions 5) Dunes 6) Transaction fees. Very assistance! Such knowledge! What specific help do you need?"
  },
  {
    keywords: ["who are you", "your name", "who made you", "about you"],
    response: "I am DogeSeekAI! Much helpful assistant for your Degentralized Wallet experience. I know many things about Dogecoin, DRC-20 tokens, Doginals inscriptions, and Dunes. Very knowledge! Such support! I speak in Doge language because is most fun way! Wow!"
  },
  
  // Default response if no keywords match
  {
    keywords: ["default"],
    response: "Hmm, not sure about that one. Much confusion! Very uncertainty! Try asking about wallets, sending Dogecoin, inscriptions, DRC-20 tokens, or Dunes instead? Such topics I know well! Wow!"
  }
];

// Function to find the best matching response based on user input
export function findBestResponse(userInput: string): string {
  const input = userInput.toLowerCase();
  
  // Define scores for different matching types
  const exactMatchScore = 100;
  const phraseMatchScore = 50;
  const wordMatchScore = 20;
  const partialWordMatchScore = 10;
  
  // Track best match and its score
  let bestMatch: ResponseEntry | null = null;
  let bestScore = 0;
  
  // Process all responses except default
  for (const entry of dogeGuideResponses) {
    // Skip the default response in initial scoring
    if (entry.keywords.includes("default")) continue;
    
    let currentScore = 0;
    
    // Check for exact matches (exact phrases)
    for (const keyword of entry.keywords) {
      const lowerKeyword = keyword.toLowerCase();
      
      // Exact match
      if (input === lowerKeyword) {
        currentScore += exactMatchScore;
        continue;
      }
      
      // Phrase match (input contains full keyword)
      if (input.includes(lowerKeyword)) {
        currentScore += phraseMatchScore;
        continue;
      }
      
      // Word match (individual words)
      const keywordWords = lowerKeyword.split(/\s+/);
      const inputWords = input.split(/\s+/);
      
      for (const keywordWord of keywordWords) {
        if (keywordWord.length < 3) continue; // Skip very short words
        
        // Full word match
        if (inputWords.includes(keywordWord)) {
          currentScore += wordMatchScore;
        } 
        // Partial word match (for longer keywords)
        else if (keywordWord.length > 4 && input.includes(keywordWord)) {
          currentScore += partialWordMatchScore;
        }
      }
    }
    
    // Update best match if current score is higher
    if (currentScore > bestScore) {
      bestScore = currentScore;
      bestMatch = entry;
    }
  }
  
  // If reasonable match found (score threshold)
  if (bestScore >= wordMatchScore) {
    return bestMatch!.response;
  }
  
  // Check for question patterns that might help direct the user
  const questionPatterns = [
    { pattern: /what is|what are|explain|tell me about|definition/i, response: "Much curious! To learn about specific features, try asking about 'What is DRC-20?', 'What are Dunes?', 'Explain inscriptions', or 'Tell me about Dogecoin'. Very knowledge awaits!" },
    { pattern: /how do i|how to|steps|process/i, response: "Very how-to! For instructions, try asking specific questions like 'How to create wallet?', 'How to mint tokens?', or 'How to send Dunes?'. Much clarity comes with specific questions!" },
    { pattern: /\?$/i, response: "Such question! Very thinking! For best answers, try asking about specific wallet features, DRC-20 tokens, Dunes, or inscriptions. More specific questions get better answers! Wow!" }
  ];
  
  // Check if the input matches any question patterns
  for (const pattern of questionPatterns) {
    if (pattern.pattern.test(input)) {
      return pattern.response;
    }
  }
  
  // Fall back to default response if no match
  const defaultResponse = dogeGuideResponses.find(entry => entry.keywords.includes("default"));
  return defaultResponse ? defaultResponse.response : 
    "Wow! Such question! Very thinking! I'm not sure how to answer that one. Maybe try asking about Dogecoin wallet features?";
}