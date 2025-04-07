/**
 * Utility functions for formatting MetaMask snap parameters
 * Properly formats parameters for the DoggyFi Kobosu snap
 */

export interface AddressParams {
  addressIndex: number;
}

/**
 * Format addressParams object according to the Kobosu snap requirements
 * Ensures parameters are in the correct format to avoid "params must be instance of `addressParams`" errors
 * 
 * @param addressIndex The address index (usually 0)
 * @returns A properly formatted addressParams object
 */
export function formatAddressParams(addressIndex: number = 0): AddressParams {
  return {
    addressIndex
  };
}

/**
 * Creates a properly formatted wallet_invokeSnap request for the Kobosu snap
 * 
 * @param method The snap method to call (e.g., "doge_getAddress")
 * @param addressIndex The address index to use (defaults to 0)
 * @returns A properly formatted request object
 */
export function createSnapRequest(method: string, addressIndex: number = 0) {
  return {
    method: "wallet_invokeSnap",
    params: {
      snapId: "npm:@doggyfi-official/kobosu",
      request: {
        method,
        params: formatAddressParams(addressIndex)
      }
    }
  };
}