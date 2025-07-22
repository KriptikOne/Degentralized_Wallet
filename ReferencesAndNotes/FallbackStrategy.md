# DoggyFi API Fallback Strategy

## Overview
This document outlines the strategy used for API fallbacks in DoggyFi to ensure maximum reliability and data completeness.

## Key Concepts

### Parallel API Requests
- All potential API sources are queried simultaneously rather than sequentially
- Results are merged to provide the most comprehensive data
- Faster response times compared to sequential fallbacks

### Data Prioritization Rules
1. Direct data from MetaMask snap is always prioritized when available
2. When multiple fallbacks provide conflicting data:
   - Higher balances are preferred (to avoid understating user funds)
   - More comprehensive transaction lists are preferred
   - Sources with more details (inputs/outputs) are preferred for transaction details

### Error Handling
- Each API source's errors are tracked independently
- Detailed error information is collected for debugging
- Even if some APIs fail, usable data from successful sources is still returned

## Supported Endpoints and Fallbacks

### Balance Information
1. MetaMask Kobosu Snap (`doge_getBalance`)
2. Doggy Market API
3. BlockCypher API
4. Wonky-ord (HTML parsing)

### Transaction Information
1. MetaMask Kobosu Snap (`doge_getTransactions`)
2. Doggy Market API
3. BlockCypher API
4. Wonky-ord (HTML parsing for inscription-related transactions)

### Transaction Details
1. Doggy Market API
2. BlockCypher API
3. Wonky-ord (HTML parsing for inscription details)

### DRC-20 Token Information
1. Ordifind API

## HTML Parsing
For APIs that return HTML instead of JSON (like Wonky-ord), we use regex pattern matching to extract:
- Balance information
- Transaction IDs
- Inscription details
- UTXO counts

## Merging Strategy

### Balance Merging
- Use maximum balance value from any source
- Store source-specific data in separate fields
- Present consolidated balance with best source attribution

### Transaction Merging
- Combine transactions from all sources
- Remove duplicates based on txid
- Sort by timestamp (newest first)
- Preserve source-specific metadata in extended fields

### Transaction Details Merging
- Use most detailed source for inputs/outputs
- Merge metadata like inscription information from specialized sources
- Present consolidated view with source attributions

## Exchange Rate and Fee Information
- CoinGecko for DOGE/USD exchange rates
- BlockCypher for fee rate information
- Local caching to prevent API rate limiting
