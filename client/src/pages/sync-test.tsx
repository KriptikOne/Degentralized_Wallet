/**
 * Wallet Sync Test Page
 * 
 * This page provides buttons to test wallet synchronization features
 * and displays logs of the synchronization process.
 */
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { triggerWalletSync } from '@/utils/connection-utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useSyncManager, SyncEvent } from '@/lib/wallet-sync-manager';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function SyncTestPage() {
  const [logs, setLogs] = useState<Array<{message: string, timestamp: number}>>([]);
  const [connected, setConnected] = useState<boolean>(false);
  const syncManager = useSyncManager();
  
  // Add a log message to the console
  const addLog = (message: string) => {
    setLogs(prevLogs => [
      { message, timestamp: Date.now() },
      ...prevLogs.slice(0, 99) // Keep only the last 100 logs
    ]);
  };
  
  // Run a full wallet sync
  const runFullSync = () => {
    addLog('🚀 Running full wallet sync test...');
    triggerWalletSync(true);
  };
  
  // Run a critical data sync only
  const runCriticalSync = () => {
    addLog('🚀 Running critical data sync test...');
    (window as any).testCriticalSync();
  };
  
  // Clear the logs
  const clearLogs = () => {
    setLogs([]);
    addLog('Logs cleared');
  };
  
  // Process console logs to display them in the UI
  useEffect(() => {
    // Keep a reference to the original console.log
    const originalLog = console.log;
    
    // Override console.log to capture messages
    console.log = (...args) => {
      // Call the original console.log
      originalLog(...args);
      
      // Format the log message
      const message = args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      }).join(' ');
      
      // Filter for wallet sync related logs
      if (message.includes('sync') || 
          message.includes('wallet') || 
          message.includes('fetch') || 
          message.includes('MetaMask') ||
          message.includes('connection') ||
          message.includes('balance') ||
          message.includes('address') ||
          message.includes('transaction')) {
        addLog(message);
      }
    };
    
    // Check connection state
    const checkConnection = () => {
      const isConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      setConnected(isConnected);
    };
    
    // Listen for connection state changes
    const handleConnectionUpdate = () => {
      checkConnection();
      addLog('Connection state changed');
    };
    
    // Subscribe to wallet sync events
    const handleSyncStarted = () => {
      addLog('📊 Wallet sync started');
    };
    
    const handleSyncCompleted = () => {
      addLog('✅ Wallet sync completed');
    };
    
    const handleSyncError = (error: Error) => {
      addLog(`❌ Wallet sync error: ${error.message}`);
    };
    
    // Register event listeners
    window.addEventListener('metamask_connection_updated', handleConnectionUpdate);
    syncManager.subscribe(SyncEvent.SYNC_STARTED, handleSyncStarted);
    syncManager.subscribe(SyncEvent.SYNC_COMPLETED, handleSyncCompleted);
    syncManager.subscribe(SyncEvent.SYNC_ERROR, handleSyncError);
    
    // Check initial connection state
    checkConnection();
    
    // Clean up
    return () => {
      console.log = originalLog;
      window.removeEventListener('metamask_connection_updated', handleConnectionUpdate);
      // No need to unsubscribe from syncManager events as they return cleanup functions
    };
  }, [syncManager]);
  
  return (
    <div className="container mx-auto py-8">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Wallet Sync Test Dashboard</CardTitle>
          <CardDescription>
            Test and monitor wallet synchronization processes
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Alert className={`mb-4 ${connected ? 'bg-green-100' : 'bg-red-100'}`}>
            <AlertTitle>
              {connected ? '✅ Connected to MetaMask' : '❌ Not connected to MetaMask'}
            </AlertTitle>
            <AlertDescription>
              {connected 
                ? 'Wallet synchronization features are available' 
                : 'Connect to MetaMask to enable synchronization features'}
            </AlertDescription>
          </Alert>
          
          <div className="flex flex-wrap gap-4 mb-6">
            <Button onClick={runFullSync} variant="default">
              Run Full Sync
            </Button>
            <Button onClick={runCriticalSync} variant="outline">
              Run Critical Sync
            </Button>
            <Button onClick={clearLogs} variant="secondary">
              Clear Logs
            </Button>
          </div>
          
          <div className="border rounded-md p-2">
            <h3 className="font-medium mb-2">Sync Logs</h3>
            <ScrollArea className="h-[400px] w-full rounded-md border p-4">
              {logs.map((log, index) => (
                <div key={index} className="mb-1 text-sm font-mono break-words">
                  <span className="text-gray-500 mr-2">
                    {new Date(log.timestamp).toLocaleTimeString()}:
                  </span>
                  {log.message}
                </div>
              ))}
              {logs.length === 0 && (
                <p className="text-center text-gray-500 italic">No logs available</p>
              )}
            </ScrollArea>
          </div>
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <p className="text-sm text-gray-500">
            Use the browser console for more detailed logs
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}