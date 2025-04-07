/**
 * Direct implementation of the addressParams class for the Kobosu snap
 * This file MUST be pure JavaScript with no TypeScript
 * to avoid any interference with the class definition
 */

// Define the addressParams class EXACTLY as the snap expects
function addressParams(addressIndex) {
  if (!(this instanceof addressParams)) {
    return new addressParams(addressIndex);
  }
  this.addressIndex = addressIndex || 0;
}

// Export to be used in the rest of the application
module.exports = {
  addressParams
};