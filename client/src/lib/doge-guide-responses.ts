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
    keywords: ["mint", "token mint", "minting"],
    response: "For minting: 1) Go to Tokens page 2) Click 'Mint DRC-20' 3) Enter token ticker 4) Enter amount to mint (must be less than mint limit) 5) Confirm transaction. Much supply! Very tokenomics! Minting creates actual tokens in wallet."
  },
  {
    keywords: ["send token", "transfer token", "token to friend"],
    response: "Sending tokens much easy! 1) Go to Tokens page 2) Click 'Send DRC-20' 3) Enter token ticker, amount, recipient address, and UTXO 4) Double-check all info! 5) Confirm send. Such transfer! Very share! Remember transactions cannot be reversed!"
  },
  
  // Inscriptions/Doginals
  {
    keywords: ["inscribe", "doginal", "inscription", "digital", "nft"],
    response: "Doginals are much wow! To inscribe: 1) Go to Inscriptions page 2) Click 'Inscribe' button 3) Upload file or drop file in box 4) Set recipient address 5) Choose network fee 6) Click Inscribe. Very digital! Such ownership! Small files work best!"
  },
  {
    keywords: ["send inscription", "transfer inscription", "send doginal"],
    response: "To send inscription: 1) Go to Inscriptions page 2) Click 'Send' button 3) Select inscription ID 4) Enter recipient address 5) Set network fee 6) Confirm sending. Much transfer! Very gift! Double-check address always!"
  },
  {
    keywords: ["view inscription", "see doginal", "my inscriptions", "collection"],
    response: "To see your inscriptions collection: 1) Go to Inscriptions page 2) Default 'Collectibles' tab shows all your inscriptions 3) Click on any to see details. Many art! Such collection! Very digital assets!"
  },
  
  // Dunes
  {
    keywords: ["dune", "dunes", "deploy dune"],
    response: "For Dunes deployment: 1) Go to Dunes page 2) Click 'Deploy Dune' 3) Enter unique DUNE NAME in ALL CAPS 4) Configure settings like divisibility, premine amount 5) Deploy with network fee. Such innovation! Very dunes! Each dune is unique token standard!"
  },
  {
    keywords: ["mint dune", "dunes minting"],
    response: "To mint Dunes: 1) Go to Dunes page 2) Use 'Mint Dune' section 3) Enter dune name, amount, destination 4) Confirm transaction. Much minting! Very growth! Dunes can be transferred like other assets."
  },
  {
    keywords: ["send dune", "transfer dune"],
    response: "For sending Dunes: 1) Go to Dunes page 2) Click 'Send Dune' 3) Select dune name, amount, recipient 4) Confirm transaction. Such transfer! Very sharing! Dunes work differently than DRC-20 tokens but just as wow!"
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
    response: "I am Doge Guide! Much helpful assistant for your Dogecoin wallet experience. I know many things about Dogecoin, DRC-20 tokens, Doginals inscriptions, and Dunes. Very knowledge! Such support! I speak in Doge language because is most fun way! Wow!"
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
  
  // Check for matches in responses
  for (const entry of dogeGuideResponses) {
    // Skip the default response in initial search
    if (entry.keywords.includes("default")) continue;
    
    // Check if any keywords match the input
    if (entry.keywords.some(keyword => input.includes(keyword.toLowerCase()))) {
      return entry.response;
    }
  }
  
  // If no specific matches found, return default response
  const defaultResponse = dogeGuideResponses.find(entry => entry.keywords.includes("default"));
  return defaultResponse ? defaultResponse.response : 
    "Wow! Such question! Very thinking! I'm not sure how to answer that one. Maybe try asking about Dogecoin wallet features?";
}