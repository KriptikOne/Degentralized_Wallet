/**
 * Utility functions for formatting MetaMask snap parameters
 * Properly formats parameters for the DoggyFi Kobosu snap
 */

// The class `addressParams` must match exactly what the snap expects
export class AddressParams {
  constructor(public addressIndex: number = 0) {}
}

/**
 * Format addressParams object according to the Kobosu snap requirements
 * Ensures parameters are in the correct format to avoid "params must be instance of `addressParams`" errors
 * 
 * @param addressIndex The address index (usually 0)
 * @returns A properly formatted addressParams object as specified in DoggyFi documentation
 */
export function formatAddressParams(addressIndex: number = 0): AddressParams {
  // Return an instance of AddressParams class, not a plain object
  return new AddressParams(addressIndex);
}

/**
 * Creates a properly formatted wallet_invokeSnap request for the Kobosu snap
 * Based on DoggyFi documentation format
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