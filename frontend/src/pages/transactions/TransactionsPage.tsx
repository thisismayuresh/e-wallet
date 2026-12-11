import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  Search,
  ShieldAlert,
} from 'lucide-react';
import clsx from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { TransactionStatusBadge } from '@/components/TransactionStatusBadge';
import { TransactionTypeIcon } from '@/components/TransactionTypeIcon';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTransactions } from '@/hooks/useTransactions';
import {
  formatDate,
  formatSignedCurrency,
  formatRelativeTime,
  humanizeTransactionType,
} from '@/lib/format';
import { TransactionDetailsModal } from '@/pages/transactions/TransactionDetailsModal';
import type {
  TransactionDirection,
  TransactionStatus,
  TransactionType,
  WalletTransaction,
} from '@/types/api';

type TransactionTab = 'all' | 'in' | 'out' | 'flagged';

const PAGE_SIZE = 8;

const transactionTypeOptions = [
  { value: '', label: 'All transaction types' },
  { value: 'FUNDING', label: 'Wallet funding' },
  { value: 'TRANSFER_OUT', label: 'Transfers out' },
  { value: 'TRANSFER_IN', label: 'Transfers in' },
  { value: 'WITHDRAWAL', label: 'Withdrawals' },
];

export function TransactionsPage() {
  useDocumentTitle('Activity');
  const [activeTab, setActiveTab] = useState<TransactionTab>('all');
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedTransaction, setSelectedTransaction] =
    useState<WalletTransaction | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput, 400);

  let directionFilter: TransactionDirection | undefined;
  let statusFilter: TransactionStatus | undefined;

  if (activeTab === 'in') {
    directionFilter = 'CREDIT';
  } else if (activeTab === 'out') {
    directionFilter = 'DEBIT';
  } else if (activeTab === 'flagged') {
    statusFilter = 'FLAGGED';
  }

  const typeFilterValue = typeFilter
    ? (typeFilter as TransactionType)
    : undefined;

  const transactionsQuery = useTransactions({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch.trim() || undefined,
    type: typeFilterValue,
    direction: directionFilter,
    status: statusFilter,
  });

  const transactions = transactionsQuery.data?.items ?? [];
  const pagination = transactionsQuery.data?.meta;

  function changeTab(tab: TransactionTab): void {
    setActiveTab(tab);
    setPage(1);
  }

  function handleSearchChange(nextValue: string): void {
    setSearchInput(nextValue);
    setPage(1);
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Wallet ledger"
        title="Activity"
        description="Every credit and debit, with currency and fraud context attached."
        actions={
          <Link to="/transfer" className="button button--primary button--medium">
            <ArrowLeftRight aria-hidden="true" size={18} />
            <span>Send money</span>
          </Link>
        }
      />

      <Card className="transactions-card">
        <div className="transaction-toolbar">
          <div className="transaction-tabs" role="tablist" aria-label="Filter transactions">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              className={clsx('transaction-tab', {
                'transaction-tab--active': activeTab === 'all',
              })}
              onClick={() => changeTab('all')}
            >
              All activity
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'in'}
              className={clsx('transaction-tab', {
                'transaction-tab--active': activeTab === 'in',
              })}
              onClick={() => changeTab('in')}
            >
              <ArrowDownLeft aria-hidden="true" size={15} />
              Money in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'out'}
              className={clsx('transaction-tab', {
                'transaction-tab--active': activeTab === 'out',
              })}
              onClick={() => changeTab('out')}
            >
              <ArrowUpRight aria-hidden="true" size={15} />
              Money out
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'flagged'}
              className={clsx('transaction-tab', {
                'transaction-tab--active': activeTab === 'flagged',
              })}
              onClick={() => changeTab('flagged')}
            >
              <ShieldAlert aria-hidden="true" size={15} />
              Flagged
            </button>
          </div>

          <div className="transaction-filters">
            <Input
              aria-label="Search transactions"
              placeholder="Search description, reference, email…"
              value={searchInput}
              onChange={(event) => handleSearchChange(event.target.value)}
              prefix={<Search aria-hidden="true" size={17} />}
            />
            <Select
              aria-label="Filter transaction type"
              value={typeFilter}
              options={transactionTypeOptions}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {transactionsQuery.isLoading ? (
          <div className="transaction-list transaction-list--loading">
            <Skeleton height={64} />
            <Skeleton height={64} />
            <Skeleton height={64} />
            <Skeleton height={64} />
            <Skeleton height={64} />
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={<ReceiptText aria-hidden="true" />}
            title="No transactions found"
            description="Try changing your filters or make your first transfer."
            action={
              <Link
                to="/transfer"
                className="button button--primary button--medium"
              >
                Send money
              </Link>
            }
          />
        ) : (
          <>
            <div className="transaction-table-wrapper">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th className="transaction-table__amount-heading">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="transaction-table__row"
                      tabIndex={0}
                      onClick={() => setSelectedTransaction(transaction)}
                      onKeyDown={(event) => {
                        if (
                          event.key === 'Enter' ||
                          event.key === ' '
                        ) {
                          event.preventDefault();
                          setSelectedTransaction(transaction);
                        }
                      }}
                    >
                      <td>
                        <div className="transaction-cell">
                          <TransactionTypeIcon
                            type={transaction.type}
                            direction={transaction.direction}
                            size="small"
                          />
                          <div>
                            <strong>{transaction.description}</strong>
                            <span>{transaction.reference}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="transaction-cell__type">
                          <span>
                            {humanizeTransactionType(transaction.type)}
                          </span>
                          {transaction.counterparty ? (
                            <small>
                              {transaction.direction === 'CREDIT'
                                ? 'from'
                                : 'to'}{' '}
                              {transaction.counterparty.displayName}
                            </small>
                          ) : (
                            <small>
                              {transaction.currency} wallet
                            </small>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="transaction-cell__date">
                          <span>{formatDate(transaction.createdAt)}</span>
                          <small>
                            {formatRelativeTime(transaction.createdAt)}
                          </small>
                        </div>
                      </td>
                      <td>
                        <TransactionStatusBadge status={transaction.status} />
                        {transaction.status === 'FLAGGED' && (
                          <Badge tone="warning">
                            Score {transaction.fraud.score}
                          </Badge>
                        )}
                      </td>
                      <td>
                        <div
                          className={`transaction-table__amount transaction-table__amount--${transaction.direction.toLowerCase()}`}
                        >
                          <strong>
                            {formatSignedCurrency(
                              transaction.amount,
                              transaction.currency,
                              transaction.direction,
                            )}
                          </strong>
                          <small>{transaction.currency}</small>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="transaction-pagination">
              <span>
                {pagination?.total ?? 0}{' '}
                {(pagination?.total ?? 0) === 1
                  ? 'transaction'
                  : 'transactions'}
              </span>
              <div className="transaction-pagination__controls">
                <Button
                  variant="secondary"
                  size="small"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  leftIcon={<ChevronLeft aria-hidden="true" size={16} />}
                >
                  Previous
                </Button>
                <span className="transaction-pagination__page">
                  Page {pagination?.page ?? 1} of{' '}
                  {pagination?.totalPages || 1}
                </span>
                <Button
                  variant="secondary"
                  size="small"
                  disabled={
                    !pagination || page >= pagination.totalPages
                  }
                  onClick={() => setPage((current) => current + 1)}
                  rightIcon={<ChevronRight aria-hidden="true" size={16} />}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <TransactionDetailsModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  );
}
