import { useTransactionMonitor } from '@/hooks/use-transaction-monitor';

export function TransactionMonitorInitializer() {
  // Initialize transaction monitoring
  useTransactionMonitor();
  
  // This component doesn't render anything
  return null;
}