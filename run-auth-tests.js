#!/usr/bin/env node

/**
 * This script runs the authentication flow tests in a Node.js environment.
 * It loads the test-auth-flow-script.js file and executes it to verify that the
 * authentication flow works correctly.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Create a mock localStorage API for the tests
class MockLocalStorage {
  constructor() {
    this.store = {};
  }
  
  getItem(key) {
    return this.store[key] || null;
  }
  
  setItem(key, value) {
    this.store[key] = String(value);
  }
  
  removeItem(key) {
    delete this.store[key];
  }
  
  clear() {
    this.store = {};
  }
}

// Set up global localStorage
global.localStorage = new MockLocalStorage();

// Load the test script
console.log("Loading authentication flow test script...");
const testScriptPath = path.join(process.cwd(), 'test-auth-flow-script.js');

if (!fs.existsSync(testScriptPath)) {
  console.error("Error: Test script not found at", testScriptPath);
  process.exit(1);
}

const testScriptContent = fs.readFileSync(testScriptPath, 'utf8');

// Execute the test script
console.log("Executing authentication flow tests...");

try {
  eval(testScriptContent);
  console.log("\n✅ All authentication flow tests completed!");
  process.exit(0);
} catch (error) {
  console.error("❌ Error executing tests:", error);
  process.exit(1);
}