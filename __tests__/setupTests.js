// __tests__/setupTests.js

// Define mock function for use throughout
const mockFn = () => {};

// Mock CustomEvent for test environment
global.CustomEvent = class CustomEvent {
  constructor(event, options) {
    this.type = event;
    this.detail = options?.detail;
    this.bubbles = options?.bubbles || false;
    this.cancelable = options?.cancelable || false;
  }
};

// Mock localStorage
if (!global.localStorage) {
  global.localStorage = {
    getItem: mockFn,
    setItem: mockFn,
    removeItem: mockFn,
    clear: mockFn,
  };
}

// Mock sessionStorage
if (!global.sessionStorage) {
  global.sessionStorage = {
    getItem: mockFn,
    setItem: mockFn,
    removeItem: mockFn,
    clear: mockFn,
  };
}

// Add window.location mock
if (!global.window) {
  global.window = {};
}

Object.defineProperty(window, 'location', {
  value: {
    href: 'http://localhost/',
    pathname: '/',
    search: '',
    hash: '',
    reload: mockFn,
    assign: mockFn,
    replace: mockFn,
  },
  writable: true,
});

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: () => ({
    matches: false,
    media: '',
    onchange: null,
    addListener: mockFn, // Deprecated
    removeListener: mockFn, // Deprecated
    addEventListener: mockFn,
    removeEventListener: mockFn,
    dispatchEvent: mockFn,
  }),
});

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor(callback) {
    this.callback = callback;
  }
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor(callback) {
    this.callback = callback;
  }
  disconnect() {}
  observe() {}
  unobserve() {}
};