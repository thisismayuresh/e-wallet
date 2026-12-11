import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { TransactionStatusBadge } from '@/components/TransactionStatusBadge';
import { TransactionTypeIcon } from '@/components/TransactionTypeIcon';
import {
  formatCurrency,
  formatDateTime,
  formatRate,
  humanizeFraudReason,
  humanizeTransactionType,
} from '@/lib/format';
import type { WalletTransaction } from '@/types/api';

interface TransactionDetailsModalProps {
  transaction: WalletTransaction | null;
  onClose: () => void;
}

export function TransactionDetailsModal({
  transaction,
  onClose,
}: TransactionDetailsModalProps) {
  return (
    <Modal
      isOpen={Boolean(transaction)}
      onClose={onClose}
      title="Transaction details"
      description={transaction?.reference}
      size="medium"
    >
      {transaction && (
        <div className="transaction-details">
          <div className="transaction-details__hero">
            <TransactionTypeIcon
              type={transaction.type}
              direction={transaction.direction}
              size="medium"
            />
            <div>
              <span>{humanizeTransactionType(transaction.type)}</span>
              <strong>
                {transaction.direction === 'CREDIT' ? '+' : '−'}
                {formatCurrency(transaction.amount, transaction.currency)}
              </strong>
            </div>
            <TransactionStatusBadge status={transaction.status} />
          </div>

          {transaction.status === 'FLAGGED' && (
            <div className="fraud-alert">
              <AlertTriangle aria-hidden="true" />
              <div>
                <strong>Flagged for security review</strong>
                <p>
                  Fraud score {transaction.fraud.score}/100 based on recent
                  wallet activity.
                </p>
                {transaction.fraud.reasons.length > 0 && (
                  <ul>
                    {transaction.fraud.reasons.map((reason) => (
                      <li key={reason}>{humanizeFraudReason(reason)}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          <dl className="details-grid">
            <div>
              <dt>Date</dt>
              <dd>{formatDateTime(transaction.createdAt)}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{humanizeTransactionType(transaction.type)}</dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd>{transaction.description}</dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd>{transaction.reference}</dd>
            </div>
            <div>
              <dt>Wallet amount</dt>
              <dd>
                {formatCurrency(transaction.amount, transaction.currency)}
              </dd>
            </div>
            <div>
              <dt>USD equivalent</dt>
              <dd>{formatCurrency(transaction.amountInUsd, 'USD')}</dd>
            </div>
            <div>
              <dt>Balance before</dt>
              <dd>
                {formatCurrency(
                  transaction.balanceBefore,
                  transaction.currency,
                )}
              </dd>
            </div>
            <div>
              <dt>Balance after</dt>
              <dd>
                {formatCurrency(
                  transaction.balanceAfter,
                  transaction.currency,
                )}
              </dd>
            </div>
            {transaction.sourceAmount && transaction.sourceCurrency && (
              <div>
                <dt>Submitted amount</dt>
                <dd>
                  {formatCurrency(
                    transaction.sourceAmount,
                    transaction.sourceCurrency,
                  )}
                </dd>
              </div>
            )}
            <div>
              <dt>Exchange rate</dt>
              <dd>{formatRate(transaction.exchangeRate)}</dd>
            </div>
            {transaction.counterparty && (
              <div>
                <dt>Counterparty</dt>
                <dd>
                  {transaction.counterparty.displayName}
                  <span className="details-grid__subtle">
                    {transaction.counterparty.email} ·{' '}
                    {transaction.counterparty.walletCurrency} wallet
                  </span>
                </dd>
              </div>
            )}
            <div>
              <dt>Direction</dt>
              <dd>
                {transaction.direction === 'CREDIT' ? (
                  <Badge tone="success">
                    <ArrowDownLeft aria-hidden="true" size={13} />
                    Credit
                  </Badge>
                ) : (
                  <Badge tone="neutral">
                    <ArrowUpRight aria-hidden="true" size={13} />
                    Debit
                  </Badge>
                )}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </Modal>
  );
}
