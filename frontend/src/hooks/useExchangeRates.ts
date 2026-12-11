import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useExchangeRates() {
  return useQuery({
    queryKey: ['exchange-rates'],
    queryFn: () => api.exchangeRates.list(),
    staleTime: 5 * 60 * 1000,
  });
}
