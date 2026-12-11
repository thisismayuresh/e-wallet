import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useWallet() {
  return useQuery({
    queryKey: ['wallet'],
    queryFn: () => api.wallet.get(),
  });
}

export function useDailyLimits() {
  return useQuery({
    queryKey: ['daily-limits'],
    queryFn: () => api.transactions.limits(),
  });
}
