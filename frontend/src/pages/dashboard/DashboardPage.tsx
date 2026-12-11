import { useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ArrowUpRight,
  ChevronRight,
  CircleDollarSign,
  Coins,
  Info,
  Landmark,
  ReceiptText,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { TransactionStatusBadge } from '@/components/TransactionStatusBadge';
import { TransactionTypeIcon } from '@/components/TransactionTypeIcon';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useExchangeRates } from '@/hooks/useExchangeRates';
import {
  useTransactionAnalytics,
  useTransactions,
} from '@/hooks/useTransactions';
import { useDailyLimits, useWallet } from '@/hooks/useWallet';
import {
  formatCurrency,
  formatRate,
  formatRelativeTime,
  formatSignedCurrency,
  formatWalletId,
} from '@/lib/format';
import { FundWithdrawModal } from '@/pages/dashboard/FundWithdrawModal';
import { ActivityChart } from '@/pages/dashboard/ActivityChart';
import type { TransactionType } from '@/types/api';

type MoneyModalMode = 'fund' | 'withdraw';

function getGreeting(): string {
  const currentHour = new Date().getHours();

  if (currentHour < 12) {
    return 'Good morning';
  }

  if (currentHour < 18) {
    return 'Good afternoon';
  }

  return 'Good evening';
}

function getTransactionSubtitle(
  type: TransactionType,
  counterpartyEmail: string | null,
): string {
  if (type === 'TRANSFER_IN' && counterpartyEmail) {
    return `From ${counterpartyEmail}`;
  }

  if (type === 'TRANSFER_OUT' && counterpartyEmail) {
    return `To ${counterpartyEmail}`;
  }

  if (type === 'FUNDING') {
    return 'Added to wallet';
  }

  return 'Withdrawn from wallet';
}

export function DashboardPage() {
  useDocumentTitle('Overview');
  const { user } = useAuth();
  const [modalMode, setModalMode] = useState<MoneyModalMode | null>(null);
  const [greeting] = useState(getGreeting);
  const [todayLabel] = useState(() => format(new Date(), 'EEEE, MMMM d'));

  const walletQuery = useWallet();
  const limitsQuery = useDailyLimits();
  const analyticsQuery = useTransactionAnalytics(7);
  const recentTransactionsQuery = useTransactions({ page: 1, limit: 5 });
  const exchangeRatesQuery = useExchangeRates();

  const wallet = walletQuery.data;
  const limits = limitsQuery.data;
  const analytics = analyticsQuery.data;
  const recentTransactions = recentTransactionsQuery.data?.items ?? [];
  const exchangeRates = exchangeRatesQuery.data ?? [];
  const visibleExchangeRates = exchangeRates.filter(
    (rate) => rate.currencyCode !== wallet?.currency,
  );

  const isLoading = walletQuery.isLoading || limitsQuery.isLoading;

  if (!user) {
    return null;
  }

  if (isLoading || !wallet || !limits) {
    return (
      <div className="page-stack">
        <PageHeader
          title="Loading your wallet"
          description="Fetching balances and recent activity."
        />
        <Skeleton height={260} />
        <div className="dashboard-stats">
          <Skeleton height={118} />
          <Skeleton height={118} />
          <Skeleton height={118} />
        </div>
        <Skeleton height={320} />
      </div>
    );
  }

  const limitTone =
    limits.percentUsed >= 100
      ? 'danger'
      : limits.percentUsed >= 80
        ? 'warning'
        : 'brand';
  const limitResetTime = format(
    new Date(limits.resetsAt),
    'h:mm a',
  );

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={todayLabel}
        title={`${greeting}, ${user.firstName}.`}
        description="Here is a clear view of your money and recent movement."
        actions={
          <Link to="/transfer" className="button button--primary button--medium">
            <ArrowLeftRight aria-hidden="true" size={18} />
            <span>Send money</span>
          </Link>
        }
      />

      <section className="dashboard-hero">
        <div className="balance-card">
          <div className="balance-card__top">
            <span className="balance-card__label">Total balance</span>
            <Badge tone="neutral">
              <span className="balance-card__currency">
                {wallet.currency} wallet
              </span>
            </Badge>
          </div>
          <strong className="balance-card__amount">
            {formatCurrency(wallet.balance, wallet.currency)}
          </strong>
          <div className="balance-card__meta">
            <span>
              <WalletCards aria-hidden="true" size={16} />
              Wallet {formatWalletId(wallet.id)}
            </span>
            <span>
              <ShieldCheck aria-hidden="true" size={16} />
              Protected and monitored
            </span>
          </div>
          <div className="balance-card__actions">
            <button
              type="button"
              className="balance-action"
              onClick={() => setModalMode('fund')}
            >
              <span className="balance-action__icon">
                <ArrowDownToLine aria-hidden="true" />
              </span>
              <span>
                Add money
                <small>Top up balance</small>
              </span>
            </button>
            <Link to="/transfer" className="balance-action">
              <span className="balance-action__icon">
                <ArrowUpRight aria-hidden="true" />
              </span>
              <span>
                Send
                <small>To another wallet</small>
              </span>
            </Link>
            <button
              type="button"
              className="balance-action"
              onClick={() => setModalMode('withdraw')}
            >
              <span className="balance-action__icon">
                <ArrowUpFromLine aria-hidden="true" />
              </span>
              <span>
                Withdraw
                <small>Move money out</small>
              </span>
            </button>
          </div>
        </div>

        <Card className="limit-card">
          <div className="card-heading">
            <div>
              <span className="card-heading__eyebrow">Daily outgoing limit</span>
              <h2>
                {formatCurrency(limits.remainingUsd, 'USD')}
                <small>left today</small>
              </h2>
            </div>
            <span className="card-heading__icon">
              <CircleDollarSign aria-hidden="true" />
            </span>
          </div>
          <ProgressBar value={limits.percentUsed} tone={limitTone} />
          <div className="limit-card__meter">
            <span>
              {formatCurrency(limits.spentUsd, 'USD')} of{' '}
              {formatCurrency(limits.limitUsd, 'USD')} used
            </span>
            <span>{limits.percentUsed}%</span>
          </div>
          <div className="limit-card__reset">
            <Info aria-hidden="true" size={15} />
            Resets at {limitResetTime} UTC
          </div>
          <div className="limit-card__policy">
            <ShieldCheck aria-hidden="true" />
            <p>
              We flag {limits.fraudPolicy.highValueVelocityCount}+ high-value
              transfers within{' '}
              {limits.fraudPolicy.velocityWindowMinutes} minutes.
            </p>
          </div>
        </Card>
      </section>

      <section className="dashboard-stats">
        <Card className="stat-card" padding="compact">
          <span className="stat-card__icon stat-card__icon--in">
            <ArrowDownLeft aria-hidden="true" />
          </span>
          <div>
            <span className="stat-card__label">Money in · 7 days</span>
            <strong>
              {analytics
                ? formatCurrency(analytics.totals.moneyIn, wallet.currency)
                : '—'}
            </strong>
            <small className="stat-card__trend stat-card__trend--positive">
              <TrendingUp aria-hidden="true" size={14} />
              Incoming credits
            </small>
          </div>
        </Card>

        <Card className="stat-card" padding="compact">
          <span className="stat-card__icon stat-card__icon--out">
            <ArrowUpRight aria-hidden="true" />
          </span>
          <div>
            <span className="stat-card__label">Money out · 7 days</span>
            <strong>
              {analytics
                ? formatCurrency(analytics.totals.moneyOut, wallet.currency)
                : '—'}
            </strong>
            <small className="stat-card__trend">
              <TrendingDown aria-hidden="true" size={14} />
              Transfers and withdrawals
            </small>
          </div>
        </Card>

        <Card className="stat-card" padding="compact">
          <span className="stat-card__icon stat-card__icon--neutral">
            <Landmark aria-hidden="true" />
          </span>
          <div>
            <span className="stat-card__label">Net flow · 7 days</span>
            <strong>
              {analytics
                ? formatCurrency(analytics.totals.net, wallet.currency)
                : '—'}
            </strong>
            <small className="stat-card__trend">
              <Coins aria-hidden="true" size={14} />
              All transactions included
            </small>
          </div>
        </Card>
      </section>

      <section className="dashboard-grid">
        <Card className="chart-card">
          <div className="card-heading card-heading--row">
            <div>
              <span className="card-heading__eyebrow">Cash flow</span>
              <h2>Last 7 days</h2>
            </div>
            <div className="chart-legend">
              <span>
                <i className="chart-legend__dot chart-legend__dot--in" />
                Money in
              </span>
              <span>
                <i className="chart-legend__dot chart-legend__dot--out" />
                Money out
              </span>
            </div>
          </div>
          {analytics ? (
            <ActivityChart analytics={analytics} />
          ) : (
            <Skeleton height={220} />
          )}
        </Card>

        <Card className="rates-card">
          <div className="card-heading card-heading--row">
            <div>
              <span className="card-heading__eyebrow">Reference rates</span>
              <h2>Exchange rates</h2>
            </div>
            <Link className="text-link" to="/exchange-rates">
              View all
              <ChevronRight aria-hidden="true" size={15} />
            </Link>
          </div>
          <div className="rates-list">
            {visibleExchangeRates.slice(0, 4).map((rate) => (
              <div className="rate-row" key={rate.currencyCode}>
                <span className="currency-token">
                  {rate.currencyCode}
                </span>
                <span className="rate-row__name">{rate.name}</span>
                <span className="rate-row__value">
                  1 USD = {formatRate(rate.unitsPerUsd)}
                </span>
              </div>
            ))}
          </div>
          <p className="rates-card__note">
            <Info aria-hidden="true" size={14} />
            Rates are reference values used at transaction time.
          </p>
        </Card>
      </section>

      <Card className="recent-card">
        <div className="card-heading card-heading--row">
          <div>
            <span className="card-heading__eyebrow">Latest movement</span>
            <h2>Recent activity</h2>
          </div>
          <Link className="text-link" to="/transactions">
            All transactions
            <ChevronRight aria-hidden="true" size={15} />
          </Link>
        </div>

        {recentTransactionsQuery.isLoading ? (
          <div className="transaction-list">
            <Skeleton height={68} />
            <Skeleton height={68} />
            <Skeleton height={68} />
          </div>
        ) : recentTransactions.length === 0 ? (
          <EmptyState
            icon={<ReceiptText aria-hidden="true" />}
            title="No activity yet"
            description="Add funds or send money to see your first transaction here."
            action={
              <Button onClick={() => setModalMode('fund')}>
                Add money
              </Button>
            }
          />
        ) : (
          <div className="transaction-list">
            {recentTransactions.map((transaction) => (
              <div className="transaction-row" key={transaction.id}>
                <TransactionTypeIcon
                  type={transaction.type}
                  direction={transaction.direction}
                />
                <div className="transaction-row__main">
                  <strong>{transaction.description}</strong>
                  <span>
                    {getTransactionSubtitle(
                      transaction.type,
                      transaction.counterparty?.email ?? null,
                    )}{' '}
                    · {formatRelativeTime(transaction.createdAt)}
                  </span>
                </div>
                <div className="transaction-row__status">
                  <TransactionStatusBadge status={transaction.status} />
                </div>
                <div
                  className={`transaction-row__amount transaction-row__amount--${transaction.direction.toLowerCase()}`}
                >
                  <strong>
                    {formatSignedCurrency(
                      transaction.amount,
                      transaction.currency,
                      transaction.direction,
                    )}
                  </strong>
                  <span>{transaction.currency}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <FundWithdrawModal
        key={modalMode ?? 'closed'}
        mode={modalMode}
        wallet={wallet}
        exchangeRates={exchangeRates}
        onClose={() => setModalMode(null)}
      />
    </div>
  );
}
