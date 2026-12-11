import { useState } from 'react';
import {
  ArrowDownUp,
  Calculator,
  Globe2,
  Info,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useExchangeRates } from '@/hooks/useExchangeRates';
import { useWallet } from '@/hooks/useWallet';
import { formatCurrency, formatDateTime, formatRate } from '@/lib/format';

export function ExchangeRatesPage() {
  useDocumentTitle('Exchange rates');
  const exchangeRatesQuery = useExchangeRates();
  const walletQuery = useWallet();
  const [searchInput, setSearchInput] = useState('');
  const [amount, setAmount] = useState('100');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrencyOverride, setToCurrencyOverride] = useState<
    string | null
  >(null);

  const exchangeRates = exchangeRatesQuery.data ?? [];
  const wallet = walletQuery.data;
  const toCurrency =
    toCurrencyOverride ??
    (wallet?.currency === 'EUR' ? 'GBP' : 'EUR');

  const converterCurrencyOptions = exchangeRates.map((rate) => ({
    value: rate.currencyCode,
    label: rate.currencyCode,
  }));
  const filteredRates = exchangeRates.filter((rate) => {
    const searchTerm = searchInput.trim().toLowerCase();

    if (!searchTerm) {
      return true;
    }

    return (
      rate.currencyCode.toLowerCase().includes(searchTerm) ||
      rate.name.toLowerCase().includes(searchTerm)
    );
  });

  const fromRate = exchangeRates.find(
    (rate) => rate.currencyCode === fromCurrency,
  );
  const toRate = exchangeRates.find(
    (rate) => rate.currencyCode === toCurrency,
  );
  const numericAmount = Number.parseFloat(amount || '0');
  let convertedAmount = 0;

  if (fromRate && toRate) {
    convertedAmount =
      (numericAmount / Number.parseFloat(fromRate.unitsPerUsd)) *
      Number.parseFloat(toRate.unitsPerUsd);
  }

  const crossRate =
    fromRate && toRate
      ? Number.parseFloat(toRate.unitsPerUsd) /
        Number.parseFloat(fromRate.unitsPerUsd)
      : 0;
  const latestUpdate = exchangeRates[0]?.updatedAt;

  function handleAmountChange(nextValue: string): void {
    const sanitizedValue = nextValue.replace(/[^\d.]/g, '');

    if (/^\d*(\.\d{0,2})?$/.test(sanitizedValue)) {
      setAmount(sanitizedValue);
    }
  }

  function swapCurrencies(): void {
    setFromCurrency(toCurrency);
    setToCurrencyOverride(fromCurrency);
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Reference data"
        title="Exchange rates"
        description="Understand exactly how balances convert before money moves."
        actions={
          <span className="page-header__meta">
            <RefreshCw aria-hidden="true" size={15} />
            {latestUpdate
              ? `Updated ${formatDateTime(latestUpdate)}`
              : 'Refreshed every 5 minutes'}
          </span>
        }
      />

      <div className="rates-layout">
        <Card className="rates-table-card">
          <div className="card-heading card-heading--row">
            <div>
              <span className="card-heading__eyebrow">
                USD reference table
              </span>
              <h2>Currency directory</h2>
            </div>
            <Badge tone="neutral">
              <Globe2 aria-hidden="true" size={13} />
              {exchangeRates.length} currencies
            </Badge>
          </div>

          <div className="rates-search">
            <Input
              aria-label="Search currencies"
              placeholder="Search by currency or code…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              prefix={<Search aria-hidden="true" size={17} />}
            />
          </div>

          {exchangeRatesQuery.isLoading ? (
            <div className="rates-grid">
              <Skeleton height={122} />
              <Skeleton height={122} />
              <Skeleton height={122} />
              <Skeleton height={122} />
              <Skeleton height={122} />
              <Skeleton height={122} />
            </div>
          ) : filteredRates.length === 0 ? (
            <EmptyState
              icon={<Globe2 aria-hidden="true" />}
              title="No currencies found"
              description="Try a different currency name or code."
            />
          ) : (
            <div className="rates-grid">
              {filteredRates.map((rate) => (
                <div
                  className={`rate-tile ${
                    rate.currencyCode === wallet?.currency
                      ? 'rate-tile--wallet'
                      : ''
                  }`}
                  key={rate.currencyCode}
                >
                  <div className="rate-tile__top">
                    <span className="currency-token">
                      {rate.currencyCode}
                    </span>
                    {rate.currencyCode === wallet?.currency && (
                      <Badge tone="brand">Your wallet</Badge>
                    )}
                  </div>
                  <strong>{rate.name}</strong>
                  <div className="rate-tile__values">
                    <span>
                      <small>1 USD buys</small>
                      {formatRate(rate.unitsPerUsd)}
                    </span>
                    <span>
                      <small>1 {rate.currencyCode} is</small>
                      {formatCurrency(rate.usdPerUnit, 'USD')}
                    </span>
                  </div>
                  <span className="rate-tile__symbol">
                    Symbol {rate.symbol}
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className="rates-table-card__note">
            <Info aria-hidden="true" size={15} />
            These are reference rates. The rate used for a transfer is
            captured on the transaction at the moment it is submitted.
          </p>
        </Card>

        <div className="rates-sidebar">
          <Card className="converter-card">
            <div className="card-heading">
              <div>
                <span className="card-heading__eyebrow">Quick estimate</span>
                <h2>Convert</h2>
              </div>
              <span className="card-heading__icon">
                <Calculator aria-hidden="true" />
              </span>
            </div>

            <div className="converter-form">
              <div className="converter-field">
                <Input
                  label="Amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) =>
                    handleAmountChange(event.target.value)
                  }
                />
                <Select
                  label="From"
                  value={fromCurrency}
                  options={converterCurrencyOptions}
                  onChange={(event) =>
                    setFromCurrency(event.target.value)
                  }
                />
              </div>

              <button
                type="button"
                className="converter-swap"
                onClick={swapCurrencies}
                aria-label="Swap currencies"
              >
                <ArrowDownUp aria-hidden="true" size={17} />
              </button>

              <div className="converter-field">
                <div className="converter-result">
                  <span>Converted amount</span>
                  <strong>
                    {formatCurrency(convertedAmount.toFixed(2), toCurrency)}
                  </strong>
                  <small>
                    1 {fromCurrency} = {formatRate(crossRate.toFixed(8))}{' '}
                    {toCurrency}
                  </small>
                </div>
                <Select
                  label="To"
                  value={toCurrency}
                  options={converterCurrencyOptions}
                  onChange={(event) =>
                    setToCurrencyOverride(event.target.value)
                  }
                />
              </div>
            </div>

            <div className="converter-note">
              <Info aria-hidden="true" />
              <p>
                e-wallet uses the same reference rate in this preview and
                in the transfer flow.
              </p>
            </div>
          </Card>

          <Card className="rate-insight-card">
            <span className="rate-insight-card__icon">
              <Globe2 aria-hidden="true" />
            </span>
            <h3>One wallet, many currencies</h3>
            <p>
              Your wallet keeps a primary currency, while transfers can be
              sent or received in any supported currency.
            </p>
            <p className="rate-insight-card__footnote">
              Balances are stored as precise decimal values. No floating
              point rounding.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
