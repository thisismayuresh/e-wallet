import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Info,
  LockKeyhole,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAuth } from '@/hooks/useAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useExchangeRates } from '@/hooks/useExchangeRates';
import { useMoneyActions } from '@/hooks/useMoneyActions';
import { useRecipientLookup } from '@/hooks/useRecipientLookup';
import { useDailyLimits, useWallet } from '@/hooks/useWallet';
import { getErrorMessage } from '@/lib/errors';
import {
  formatCurrency,
  formatDate,
  formatRate,
} from '@/lib/format';
import type { WalletTransaction } from '@/types/api';

const QUICK_AMOUNTS = ['50', '100', '250'];

export function TransferPage() {
  useDocumentTitle('Send money');
  const navigate = useNavigate();
  const { user } = useAuth();
  const walletQuery = useWallet();
  const limitsQuery = useDailyLimits();
  const exchangeRatesQuery = useExchangeRates();
  const { transfer, isTransferring } = useMoneyActions();

  const [recipientEmail, setRecipientEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successTransaction, setSuccessTransaction] =
    useState<WalletTransaction | null>(null);

  const debouncedRecipientEmail = useDebouncedValue(recipientEmail, 400);
  const recipientQuery = useRecipientLookup(debouncedRecipientEmail);

  const wallet = walletQuery.data;
  const limits = limitsQuery.data;
  const exchangeRates = exchangeRatesQuery.data ?? [];
  const recipient = recipientQuery.data;
  const effectiveCurrency = currency ?? wallet?.currency ?? '';

  if (!user) {
    return null;
  }

  if (walletQuery.isLoading || !wallet) {
    return (
      <div className="page-stack">
        <PageHeader
          title="Send money"
          description="Loading your wallet details."
        />
        <Card>
          <div className="form-stack">
            <div className="skeleton" style={{ height: 72 }} />
            <div className="skeleton" style={{ height: 72 }} />
            <div className="skeleton" style={{ height: 150 }} />
          </div>
        </Card>
      </div>
    );
  }

  const currencyOptions = exchangeRates.map((rate) => ({
    value: rate.currencyCode,
    label: `${rate.currencyCode} · ${rate.symbol} · ${rate.name}`,
  }));
  const selectedCurrency =
    exchangeRates.find((rate) => rate.currencyCode === effectiveCurrency) ??
    exchangeRates.find((rate) => rate.currencyCode === wallet.currency) ??
    null;
  const walletCurrencyRate =
    exchangeRates.find(
      (rate) => rate.currencyCode === wallet.currency,
    ) ?? null;
  const recipientCurrencyRate = recipient
    ? (exchangeRates.find(
        (rate) => rate.currencyCode === recipient.walletCurrency,
      ) ?? null)
    : null;

  const numericAmount = Number.parseFloat(amount || '0');
  const sourceUnits = selectedCurrency
    ? Number.parseFloat(selectedCurrency.unitsPerUsd)
    : 0;
  const walletUnits = walletCurrencyRate
    ? Number.parseFloat(walletCurrencyRate.unitsPerUsd)
    : 0;
  const recipientUnits = recipientCurrencyRate
    ? Number.parseFloat(recipientCurrencyRate.unitsPerUsd)
    : 0;

  let debitedAmount = 0;

  if (sourceUnits > 0 && walletUnits > 0) {
    debitedAmount = (numericAmount / sourceUnits) * walletUnits;
  }

  let recipientAmount = 0;

  if (sourceUnits > 0 && recipientUnits > 0) {
    recipientAmount = (numericAmount / sourceUnits) * recipientUnits;
  }

  const amountInUsd =
    sourceUnits > 0 ? numericAmount / sourceUnits : numericAmount;
  const isSelfTransfer =
    recipientEmail.trim().toLowerCase() === user.email.toLowerCase();
  const exceedsDailyLimit = limits
    ? amountInUsd > Number.parseFloat(limits.remainingUsd)
    : false;
  const hasInsufficientBalance = debitedAmount > Number.parseFloat(wallet.balance);

  const recipientLookupError =
    recipientQuery.isError &&
    debouncedRecipientEmail.trim().length > 0 &&
    !isSelfTransfer
      ? getErrorMessage(recipientQuery.error)
      : '';

  function handleAmountChange(nextValue: string): void {
    const sanitizedValue = nextValue.replace(/[^\d.]/g, '');

    if (/^\d*(\.\d{0,2})?$/.test(sanitizedValue)) {
      setAmount(sanitizedValue);
    }
  }

  const walletCurrency = wallet.currency;

  function resetForm(): void {
    setSuccessTransaction(null);
    setRecipientEmail('');
    setAmount('');
    setDescription('');
    setErrorMessage('');
    setCurrency(null);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setErrorMessage('');

    if (!recipientEmail.trim()) {
      setErrorMessage('Enter the recipient email address.');
      return;
    }

    if (isSelfTransfer) {
      setErrorMessage('You cannot transfer funds to your own wallet.');
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage('Enter an amount greater than zero.');
      return;
    }

    if (hasInsufficientBalance) {
      setErrorMessage(
        `Your ${walletCurrency} wallet does not have enough funds for this transfer.`,
      );
      return;
    }

    if (exceedsDailyLimit) {
      setErrorMessage(
        'This transfer exceeds your remaining daily outgoing limit.',
      );
      return;
    }

    try {
      const transaction = await transfer({
        recipientEmail: recipientEmail.trim().toLowerCase(),
        amount,
        currency: effectiveCurrency,
        description: description.trim() || undefined,
      });

      setSuccessTransaction(transaction);

      if (transaction.status === 'FLAGGED') {
        toast.warning(
          'Transfer sent and flagged for a quick security review.',
        );
      } else {
        toast.success('Transfer sent successfully.');
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  if (successTransaction) {
    const successRecipient =
      successTransaction.counterparty?.displayName ?? recipientEmail;
    const recipientWalletCurrency =
      successTransaction.counterparty?.walletCurrency ??
      recipient?.walletCurrency ??
      'destination';
    const sentAmount =
      successTransaction.sourceAmount ?? successTransaction.amount;
    const sentCurrency =
      successTransaction.sourceCurrency ?? successTransaction.currency;
    const recipientReceives = recipient
      ? formatCurrency(recipientAmount.toFixed(2), recipient.walletCurrency)
      : null;

    return (
      <div className="page-stack page-stack--narrow">
        <PageHeader
          eyebrow="Transfer complete"
          title="Money is on its way."
          description="The transfer is recorded in both wallets right away."
        />

        <Card className="success-card">
          <span className="success-card__icon">
            <CheckCircle2 aria-hidden="true" />
          </span>
          <h2>{formatCurrency(sentAmount, sentCurrency)} sent</h2>
          <p>
            {successRecipient} will receive{' '}
            {recipientReceives ?? 'the converted amount'} in their{' '}
            {recipientWalletCurrency} wallet.
          </p>

          <dl className="success-details">
            <div>
              <dt>Recipient</dt>
              <dd>
                {successTransaction.counterparty?.email ?? recipientEmail}
              </dd>
            </div>
            <div>
              <dt>You sent</dt>
              <dd>{formatCurrency(sentAmount, sentCurrency)}</dd>
            </div>
            <div>
              <dt>Recipient receives</dt>
              <dd>{recipientReceives ?? 'Converted at transfer time'}</dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd>{successTransaction.reference}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(successTransaction.createdAt)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <Badge
                  tone={
                    successTransaction.status === 'FLAGGED'
                      ? 'danger'
                      : 'success'
                  }
                >
                  {successTransaction.status === 'FLAGGED'
                    ? 'Flagged for review'
                    : 'Completed'}
                </Badge>
              </dd>
            </div>
          </dl>

          <div className="success-card__actions">
            <Button
              variant="secondary"
              onClick={resetForm}
              leftIcon={<ArrowUpRight aria-hidden="true" size={18} />}
            >
              Send another
            </Button>
            <Button onClick={() => navigate('/')}>
              Back to overview
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Wallet to wallet"
        title="Send money"
        description="Send across currencies with a transparent conversion preview."
        actions={
          <Link to="/" className="text-link">
            <ArrowLeft aria-hidden="true" size={16} />
            Back to overview
          </Link>
        }
      />

      <div className="transfer-layout">
        <Card className="transfer-card">
          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="form-section-heading">
              <span className="form-section-heading__step">1</span>
              <div>
                <h2>Who are you paying?</h2>
                <p>We will verify their e-wallet wallet before you send.</p>
              </div>
            </div>

            <Input
              label="Recipient email"
              type="email"
              placeholder="alice@e-wallet.dev"
              autoComplete="off"
              value={recipientEmail}
              onChange={(event) => {
                setRecipientEmail(event.target.value);
                setErrorMessage('');
              }}
              prefix={<Search aria-hidden="true" size={17} />}
              error={
                isSelfTransfer
                  ? 'This is your own wallet. Choose another recipient.'
                  : undefined
              }
            />

            {recipientQuery.isFetching && (
              <div className="recipient-lookup recipient-lookup--loading">
                <span className="spinner spinner--small" />
                Checking recipient wallet…
              </div>
            )}

            {recipient && !isSelfTransfer && (
              <div className="recipient-lookup">
                <span className="avatar avatar--small" aria-hidden="true">
                  {recipient.displayName
                    .split(' ')
                    .map((namePart) => namePart.charAt(0))
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
                <div>
                  <strong>{recipient.displayName}</strong>
                  <span>
                    {recipient.email} · {recipient.walletCurrency} wallet
                  </span>
                </div>
                <Badge tone="success" withDot>
                  Verified
                </Badge>
              </div>
            )}

            {recipientLookupError && (
              <p className="field__message field__message--error">
                {recipientLookupError}
              </p>
            )}

            <div className="form-section-heading">
              <span className="form-section-heading__step">2</span>
              <div>
                <h2>How much?</h2>
                <p>Choose the currency you want to send from.</p>
              </div>
            </div>

            <div className="amount-entry amount-entry--transfer">
              <Input
                label="You send"
                inputMode="decimal"
                placeholder="0.00"
                prefix={selectedCurrency?.symbol ?? '$'}
                value={amount}
                onChange={(event) => handleAmountChange(event.target.value)}
              />
              <Select
                label="Currency"
                value={effectiveCurrency}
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
              <button
                type="button"
                className="quick-amount"
                onClick={() =>
                  setAmount((numericAmount / 2).toFixed(2))
                }
                disabled={numericAmount <= 0}
              >
                Half
              </button>
            </div>

            <div className="transfer-summary">
              <div className="transfer-summary__row">
                <span>Debited from your {wallet.currency} wallet</span>
                <strong>
                  {formatCurrency(debitedAmount.toFixed(2), wallet.currency)}
                </strong>
              </div>
              <div className="transfer-summary__row">
                <span>
                  {recipient
                    ? `${recipient.displayName} receives`
                    : 'Recipient receives'}
                </span>
                <strong>
                  {recipient
                    ? formatCurrency(
                        recipientAmount.toFixed(2),
                        recipient.walletCurrency,
                      )
                    : '—'}
                </strong>
              </div>
              <div className="transfer-summary__row transfer-summary__row--muted">
                <span>Transfer fee</span>
                <strong>{formatCurrency('0', wallet.currency)}</strong>
              </div>
              {selectedCurrency && recipient && recipientCurrencyRate && (
                <div className="transfer-summary__rate">
                  <Info aria-hidden="true" size={15} />
                  1 {selectedCurrency.currencyCode} ={' '}
                  {formatRate(
                    (
                      recipientUnits / sourceUnits
                    ).toFixed(8),
                  )}{' '}
                  {recipient.walletCurrency}
                </div>
              )}
            </div>

            <Input
              label="Note"
              placeholder="What is this transfer for?"
              maxLength={255}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            {exceedsDailyLimit && (
              <p className="inline-warning">
                <Info aria-hidden="true" size={17} />
                This exceeds your remaining daily limit of{' '}
                {formatCurrency(limits?.remainingUsd ?? '0', 'USD')}.
              </p>
            )}

            {errorMessage && (
              <p className="form-error" role="alert">
                {errorMessage}
              </p>
            )}

            <Button
              type="submit"
              size="large"
              isFullWidth
              isLoading={isTransferring}
              rightIcon={<ArrowRight aria-hidden="true" size={18} />}
            >
              Send{' '}
              {amount
                ? formatCurrency(amount, effectiveCurrency)
                : 'money'}
            </Button>
          </form>
        </Card>

        <div className="transfer-sidebar">
          <Card className="limit-card limit-card--sidebar">
            <div className="card-heading">
              <div>
                <span className="card-heading__eyebrow">
                  Remaining today
                </span>
                <h2>
                  {formatCurrency(limits?.remainingUsd ?? '0', 'USD')}
                  <small>of {formatCurrency(limits?.limitUsd ?? '10000', 'USD')}</small>
                </h2>
              </div>
              <span className="card-heading__icon">
                <ShieldCheck aria-hidden="true" />
              </span>
            </div>
            <ProgressBar
              value={limits?.percentUsed ?? 0}
              tone={
                (limits?.percentUsed ?? 0) >= 80 ? 'warning' : 'brand'
              }
            />
            <div className="limit-card__meter">
              <span>Daily outgoing limit</span>
              <span>UTC reset</span>
            </div>
          </Card>

          <Card className="security-card">
            <div className="card-heading">
              <div>
                <span className="card-heading__eyebrow">
                  Built-in protection
                </span>
                <h2>Three checks, every transfer</h2>
              </div>
            </div>
            <ul className="security-list">
              <li>
                <LockKeyhole aria-hidden="true" />
                <span>
                  <strong>Daily limit</strong>
                  Keeps outgoing spending under your configured threshold.
                </span>
              </li>
              <li>
                <ShieldCheck aria-hidden="true" />
                <span>
                  <strong>Fraud detection</strong>
                  High-value and rapid transfers are scored and flagged.
                </span>
              </li>
              <li>
                <UserRound aria-hidden="true" />
                <span>
                  <strong>Verified recipient</strong>
                  We check the destination wallet before money moves.
                </span>
              </li>
            </ul>
          </Card>

          <div className="transfer-sidebar__note">
            <Info aria-hidden="true" />
            <p>
              Transfers are instant and recorded in both wallets with a
              shared reference and exchange rate.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
