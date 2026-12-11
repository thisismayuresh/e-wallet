import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function useRecipientLookup(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  return useQuery({
    queryKey: ['recipient-lookup', normalizedEmail],
    queryFn: () => api.wallet.lookupRecipient(normalizedEmail),
    enabled: EMAIL_PATTERN.test(normalizedEmail),
    retry: false,
    staleTime: 60_000,
  });
}
