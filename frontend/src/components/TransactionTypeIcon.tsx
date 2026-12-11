import {
  ArrowDownLeft,
  ArrowUpRight,
  Minus,
  Plus,
} from 'lucide-react';
import clsx from 'clsx';
import type {
  TransactionDirection,
  TransactionType,
} from '@/types/api';

interface TransactionTypeIconProps {
  type: TransactionType;
  direction: TransactionDirection;
  size?: 'small' | 'medium';
}

export function TransactionTypeIcon({
  type,
  direction,
  size = 'medium',
}: TransactionTypeIconProps) {
  let Icon = Plus;
  let toneClass = 'credit';

  if (type === 'WITHDRAWAL') {
    Icon = Minus;
    toneClass = 'debit';
  } else if (type === 'TRANSFER_OUT') {
    Icon = ArrowUpRight;
    toneClass = 'debit';
  } else if (type === 'TRANSFER_IN') {
    Icon = ArrowDownLeft;
    toneClass = 'credit';
  } else if (direction === 'DEBIT') {
    Icon = Minus;
    toneClass = 'debit';
  }

  return (
    <span
      className={clsx(
        'transaction-type-icon',
        `transaction-type-icon--${toneClass}`,
        `transaction-type-icon--${size}`,
      )}
    >
      <Icon aria-hidden="true" />
    </span>
  );
}
