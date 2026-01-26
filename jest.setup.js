import '@testing-library/jest-dom';

// Mock IndexedDB for tests
global.indexedDB = {
  open: jest.fn(),
  deleteDatabase: jest.fn(),
  databases: jest.fn(),
};

// Mock crypto.subtle for tests
global.crypto = {
  ...global.crypto,
  subtle: {
    digest: jest.fn(),
    encrypt: jest.fn(),
    decrypt: jest.fn(),
    sign: jest.fn(),
    verify: jest.fn(),
    generateKey: jest.fn(),
    deriveKey: jest.fn(),
    deriveBits: jest.fn(),
    importKey: jest.fn(),
    exportKey: jest.fn(),
    wrapKey: jest.fn(),
    unwrapKey: jest.fn(),
  },
  getRandomValues: (arr) => {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  },
};

// Mock WebUSB for hardware wallet tests
global.navigator = {
  ...global.navigator,
  usb: {
    requestDevice: jest.fn(),
    getDevices: jest.fn(),
  },
};
