import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { TransactionFilters } from '@/types/api';

export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => api.transactions.list(filters),
  });
}

export function useTransactionAnalytics(days = 7) {
  return useQuery({
    queryKey: ['transaction-analytics', days],
    queryFn: () => api.transactions.analytics(days),
  });
}
