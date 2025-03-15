import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useExchangeRate, useFeeRate } from '@/lib/rate-service';

export default function RateTest() {
  const [backendRate, setBackendRate] = useState<any>(null);
  const [testEndpointRate, setTestEndpointRate] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { rate: exchangeRate, update: updateExchangeRate } = useExchangeRate();
  const { rate: feeRate, update: updateFeeRate } = useFeeRate();

  // Fetch rate from the regular endpoint
  async function fetchBackendRate() {
    setLoading(true);
    try {
      const response = await fetch('/api/exchange-rate/doge');
      const data = await response.json();
      setBackendRate(data);
      console.log('Backend rate data:', data);
    } catch (error) {
      console.error('Error fetching from backend:', error);
    } finally {
      setLoading(false);
    }
  }

  // Fetch rate from the test endpoint
  async function fetchTestRate() {
    setLoading(true);
    try {
      const response = await fetch('/api/test-exchange-rate');
      const data = await response.json();
      setTestEndpointRate(data);
      console.log('Test endpoint data:', data);
    } catch (error) {
      console.error('Error fetching from test endpoint:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Initial fetch
    fetchBackendRate();
    fetchTestRate();
  }, []);

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-4">Dogecoin Rate Test Page</h1>
      <p className="mb-4">This page helps diagnose issues with the exchange rate and fee rate services.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Current Rates from Service</CardTitle>
            <CardDescription>Data from rate service hooks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <span className="font-medium">Exchange Rate:</span> ${exchangeRate.toFixed(6)}
              </div>
              <div>
                <span className="font-medium">Fee Rate:</span> {feeRate.toFixed(6)} DOGE/kB
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <div className="flex gap-2">
              <Button onClick={() => updateExchangeRate()}>
                Update Exchange Rate
              </Button>
              <Button onClick={() => updateFeeRate()}>
                Update Fee Rate
              </Button>
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Backend API Response</CardTitle>
            <CardDescription>Raw response from the backend API endpoint</CardDescription>
          </CardHeader>
          <CardContent>
            {backendRate ? (
              <div className="space-y-2">
                <div>
                  <span className="font-medium">Rate:</span> ${backendRate.rate}
                </div>
                <div>
                  <span className="font-medium">Source:</span> {backendRate.source || 'Not specified'}
                </div>
                <div>
                  <span className="font-medium">Timestamp:</span> {new Date(backendRate.timestamp).toLocaleString()}
                </div>
                <div>
                  <span className="font-medium">Currency:</span> {backendRate.currency}
                </div>
              </div>
            ) : (
              <p>Loading backend rate data...</p>
            )}
          </CardContent>
          <CardFooter>
            <Button onClick={fetchBackendRate} disabled={loading}>
              {loading ? 'Loading...' : 'Refresh Backend Data'}
            </Button>
          </CardFooter>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Test Endpoint Response</CardTitle>
          <CardDescription>Raw response from the test endpoint (direct CoinGecko)</CardDescription>
        </CardHeader>
        <CardContent>
          {testEndpointRate ? (
            <div className="space-y-2">
              <div>
                <span className="font-medium">Rate:</span> ${testEndpointRate.rate}
              </div>
              <div>
                <span className="font-medium">Source:</span> {testEndpointRate.source || 'Not specified'}
              </div>
              <div>
                <span className="font-medium">Timestamp:</span> {new Date(testEndpointRate.timestamp).toLocaleString()}
              </div>
              <div>
                <span className="font-medium">Testing flag:</span> {testEndpointRate.testing ? 'Yes' : 'No'}
              </div>
            </div>
          ) : (
            <p>Loading test endpoint data...</p>
          )}
        </CardContent>
        <CardFooter>
          <Button onClick={fetchTestRate} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh Test Data'}
          </Button>
        </CardFooter>
      </Card>

      <div className="mt-8">
        <h2 className="text-xl font-bold mb-2">Debugging Information</h2>
        <pre className="bg-slate-100 dark:bg-slate-800 p-4 rounded overflow-auto">
          {JSON.stringify({ 
            backendRate,
            testEndpointRate,
            rateServiceValues: {
              exchangeRate,
              feeRate
            }
          }, null, 2)}
        </pre>
      </div>
    </div>
  );
}