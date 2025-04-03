// Simple Test for DogeSeekAI Wallet Application
import axios from 'axios';

async function testServer() {
  console.log('Running simple connectivity test...');
  
  // Configuration - testing both local and Replit domain
  const LOCAL_URL = 'http://localhost:5000';
  const REPLIT_DOMAIN = '01d9f178-c935-48ac-93cd-3c937d18523b-00-38zxert4yohq0.worf.replit.dev';
  const REPLIT_URL = `https://${REPLIT_DOMAIN}`;
  
  console.log(`Testing local URL: ${LOCAL_URL}`);
  try {
    const localResponse = await axios.get(LOCAL_URL);
    console.log('✅ Local connection successful!');
    console.log(`Status: ${localResponse.status}`);
  } catch (error) {
    console.log('❌ Local connection failed:');
    console.log(error.message);
  }
  
  console.log(`\nTesting Replit URL: ${REPLIT_URL}`);
  try {
    const replitResponse = await axios.get(REPLIT_URL);
    console.log('✅ Replit connection successful!');
    console.log(`Status: ${replitResponse.status}`);
  } catch (error) {
    console.log('❌ Replit connection failed:');
    console.log(error.message);
  }
  
  console.log('\nTesting API Endpoints:');
  
  // Test a few key API endpoints
  const endpoints = [
    { name: 'Wallets API', url: `${REPLIT_URL}/api/wallets` },
    { name: 'Chains API', url: `${REPLIT_URL}/api/chains` },
  ];
  
  for (const endpoint of endpoints) {
    console.log(`\nTesting ${endpoint.name}: ${endpoint.url}`);
    try {
      const response = await axios.get(endpoint.url);
      console.log('✅ Success!');
      console.log(`Status: ${response.status}`);
      console.log('Data:', JSON.stringify(response.data).substring(0, 100) + '...');
    } catch (error) {
      console.log('❌ Failed:');
      console.log(error.message);
    }
  }
}

// Run the simple test
testServer();