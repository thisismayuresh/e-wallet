import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useMoneyActions } from '@/hooks/useMoneyActions';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency } from '@/lib/format';
import type {
  CurrencyRate,
  MoneyActionPayload,
  WalletSummary,
} from '@/types/api';

type ModalMode = 'fund' | 'withdraw';

interface FundWithdrawModalProps {
  mode: ModalMode | null;
  wallet: WalletSummary;
  exchangeRates: CurrencyRate[];
  onClose: () => void;
}

const QUICK_AMOUNTS = ['50', '100', '500'];

export function FundWithdrawModal({
  mode,
  wallet,
  exchangeRates,
  onClose,
}: FundWithdrawModalProps) {
  const { fund, withdraw, isFunding, isWithdrawing } = useMoneyActions();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(wallet.currency);
  const [description, setDescription] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const isOpen = mode !== null;
  const isWithdrawingMode = mode === 'withdraw';
  const isSubmitting = isWithdrawingMode ? isWithdrawing : isFunding;

  const currencyOptions = exchangeRates.map((rate) => ({
    value: rate.currencyCode,
    label: `${rate.currencyCode} · ${rate.symbol}`,
  }));
  const selectedCurrency =
    exchangeRates.find((rate) => rate.currencyCode === currency) ?? null;
  const walletCurrencyRate =
    exchangeRates.find(
      (rate) => rate.currencyCode === wallet.currency,
    ) ?? null;

  let convertedPreview = '0.00';

  if (selectedCurrency && walletCurrencyRate) {
    const sourceUnits = Number.parseFloat(selectedCurrency.unitsPerUsd);
    const targetUnits = Number.parseFloat(walletCurrencyRate.unitsPerUsd);
    const numericAmount = Number.parseFloat(amount || '0');

    if (
      Number.isFinite(sourceUnits) &&
      Number.isFinite(targetUnits) &&
      sourceUnits > 0
    ) {
      convertedPreview = (
        (numericAmount / sourceUnits) *
        targetUnits
      ).toFixed(2);
    }
  }

  function handleAmountChange(nextValue: string): void {
    const sanitizedValue = nextValue.replace(/[^\d.]/g, '');

    if (/^\d*(\.\d{0,2})?$/.test(sanitizedValue)) {
      setAmount(sanitizedValue);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setErrorMessage('');

    const numericAmount = Number.parseFloat(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage('Enter an amount greater than zero.');
      return;
    }

    const payload: MoneyActionPayload = {
      amount: amount,
      currency,
      description: description.trim() || undefined,
    };

    try {
      const transaction = isWithdrawingMode
        ? await withdraw(payload)
        : await fund(payload);

      if (transaction.status === 'FLAGGED') {
        toast.warning(
          'Transaction completed and flagged for a quick security review.',
        );
      } else if (isWithdrawingMode) {
        toast.success('Withdrawal completed.');
      } else {
        toast.success('Funds added to your wallet.');
      }

      onClose();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isWithdrawingMode ? 'Withdraw funds' : 'Add funds'}
      description={
        isWithdrawingMode
          ? 'Move money out of your e-wallet wallet.'
          : 'Simulate a deposit into your wallet.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="fund-withdraw-form"
            isLoading={isSubmitting}
            leftIcon={
              isWithdrawingMode ? (
                <ArrowUpFromLine aria-hidden="true" size={18} />
              ) : (
                <ArrowDownToLine aria-hidden="true" size={18} />
              )
            }
          >
            {isWithdrawingMode ? 'Withdraw funds' : 'Add funds'}
          </Button>
        </>
      }
    >
      <form
        id="fund-withdraw-form"
        className="form-stack"
        onSubmit={handleSubmit}
      >
        <div className="amount-entry">
          <Input
            label="Amount"
            inputMode="decimal"
            placeholder="0.00"
            prefix={selectedCurrency?.symbol ?? '$'}
            value={amount}
            onChange={(event) => handleAmountChange(event.target.value)}
            autoFocus
          />
          <Select
            label="Currency"
            value={currency}
            options={currencyOptions}
            onChange={(event) => setCurrency(event.target.value)}
          />
        </div>

        <div className="quick-amounts" aria-label="Quick amounts">
          {QUICK_AMOUNTS.map((quickAmount) => (
            <button
              key={quickAmount}
              type="button"
              className="quick-amount"
              onClick={() => setAmount(quickAmount)}
            >
              {selectedCurrency?.symbol ?? '$'}
              {quickAmount}
            </button>
          ))}
        </div>

        <div className="conversion-note">
          <span>
            {isWithdrawingMode ? 'Debited from wallet' : 'Credited to wallet'}
          </span>
          <strong>
            {formatCurrency(convertedPreview, wallet.currency)}
          </strong>
        </div>

        <Input
          label="Note"
          placeholder={
            isWithdrawingMode
              ? 'What is this withdrawal for?'
              : 'What is this funding for?'
          }
          maxLength={255}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        {errorMessage && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}
      </form>
    </Modal>
  );
}
