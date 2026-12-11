import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  MoneyActionPayload,
  TransferPayload,
} from '@/types/api';

function useRefreshMoneyData() {
  const queryClient = useQueryClient();

  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['wallet'] }),
      queryClient.invalidateQueries({ queryKey: ['daily-limits'] }),
      queryClient.invalidateQueries({ queryKey: ['transactions'] }),
      queryClient.invalidateQueries({
        queryKey: ['transaction-analytics'],
      }),
      queryClient.invalidateQueries({ queryKey: ['recipient-lookup'] }),
    ]);
  };
}

export function useMoneyActions() {
  const refreshMoneyData = useRefreshMoneyData();

  const fundMutation = useMutation({
    mutationFn: (payload: MoneyActionPayload) =>
      api.transactions.fund(payload),
    onSuccess: refreshMoneyData,
  });

  const withdrawMutation = useMutation({
    mutationFn: (payload: MoneyActionPayload) =>
      api.transactions.withdraw(payload),
    onSuccess: refreshMoneyData,
  });

  const transferMutation = useMutation({
    mutationFn: (payload: TransferPayload) =>
      api.transactions.transfer(payload),
    onSuccess: refreshMoneyData,
  });

  return {
    fund: fundMutation.mutateAsync,
    withdraw: withdrawMutation.mutateAsync,
    transfer: transferMutation.mutateAsync,
    isFunding: fundMutation.isPending,
    isWithdrawing: withdrawMutation.isPending,
    isTransferring: transferMutation.isPending,
  };
}
