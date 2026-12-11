import { format, formatDistanceToNowStrict, parseISO } from 'date-fns';

const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatCurrency(
  amount: string | number,
  currency: string,
): string {
  const numericAmount =
    typeof amount === 'number' ? amount : Number.parseFloat(amount);

  if (!Number.isFinite(numericAmount)) {
    return `${currency} 0.00`;
  }

  let formatter = currencyFormatters.get(currency);

  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(currency, formatter);
  }

  try {
    return formatter.format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toFixed(2)}`;
  }
}

export function formatSignedCurrency(
  amount: string,
  currency: string,
  direction: 'CREDIT' | 'DEBIT',
): string {
  const prefix = direction === 'CREDIT' ? '+' : '−';
  return `${prefix}${formatCurrency(amount, currency)}`;
}

export function formatDate(value: string): string {
  return format(parseISO(value), 'MMM d, yyyy');
}

export function formatDateTime(value: string): string {
  return format(parseISO(value), 'MMM d, yyyy · h:mm a');
}

export function formatRelativeTime(value: string): string {
  return formatDistanceToNowStrict(parseISO(value), { addSuffix: true });
}

export function getInitials(
  firstName: string,
  lastName: string | null,
): string {
  const firstInitial = firstName.trim().charAt(0);
  const lastInitial = lastName?.trim().charAt(0) ?? '';
  return `${firstInitial}${lastInitial}`.toUpperCase() || 'P';
}

export function formatWalletId(walletId: string): string {
  return walletId.slice(0, 8).toUpperCase();
}

export function formatRate(rate: string): string {
  const numericRate = Number.parseFloat(rate);

  if (!Number.isFinite(numericRate)) {
    return '0.00';
  }

  return numericRate.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export function humanizeTransactionType(type: string): string {
  switch (type) {
    case 'FUNDING':
      return 'Wallet funding';
    case 'WITHDRAWAL':
      return 'Withdrawal';
    case 'TRANSFER_IN':
      return 'Transfer in';
    case 'TRANSFER_OUT':
      return 'Transfer out';
    default:
      return type;
  }
}

export function humanizeFraudReason(reason: string): string {
  switch (reason) {
    case 'HIGH_VALUE_TRANSACTION':
      return 'High-value transaction';
    case 'MULTIPLE_HIGH_VALUE_TRANSACTIONS':
      return 'Multiple high-value transactions in a short window';
    case 'HIGH_TRANSACTION_VELOCITY':
      return 'Unusually high transaction velocity';
    case 'NEAR_DAILY_LIMIT':
      return 'Close to the daily outgoing limit';
    default:
      return reason
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/^\w/, (character) => character.toUpperCase());
  }
}
