export interface ApiEnvelope<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorPayload {
  success: false;
  error: {
    code: string;
    message: string;
    details?: string[];
  };
  timestamp: string;
  path: string;
}

export interface WalletSummary {
  id: string;
  currency: string;
  balance: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  createdAt: string;
  wallet: WalletSummary;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: UserProfile;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
  defaultCurrency: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type TransactionType =
  | 'FUNDING'
  | 'WITHDRAWAL'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT';

export type TransactionDirection = 'CREDIT' | 'DEBIT';
export type TransactionStatus = 'COMPLETED' | 'FLAGGED';

export interface Counterparty {
  email: string;
  displayName: string;
  walletCurrency: string;
}

export interface TransactionFraud {
  score: number;
  reasons: string[];
  flagged: boolean;
}

export interface WalletTransaction {
  id: string;
  reference: string;
  type: TransactionType;
  direction: TransactionDirection;
  status: TransactionStatus;
  amount: string;
  currency: string;
  sourceAmount: string | null;
  sourceCurrency: string | null;
  exchangeRate: string;
  amountInUsd: string;
  balanceBefore: string;
  balanceAfter: string;
  description: string;
  counterparty: Counterparty | null;
  fraud: TransactionFraud;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TransactionHistory {
  items: WalletTransaction[];
  meta: PaginationMeta;
}

export interface TransactionFilters {
  page?: number;
  limit?: number;
  type?: TransactionType;
  direction?: TransactionDirection;
  status?: TransactionStatus;
  from?: string;
  to?: string;
  search?: string;
}

export interface DailyLimits {
  currency: 'USD';
  limitUsd: string;
  spentUsd: string;
  remainingUsd: string;
  percentUsed: number;
  resetsAt: string;
  fraudPolicy: {
    highValueThresholdUsd: string;
    velocityWindowMinutes: number;
    velocityMaxOutgoingTransactions: number;
    highValueVelocityCount: number;
  };
}

export interface Analytics {
  currency: string;
  periodDays: number;
  totals: {
    moneyIn: string;
    moneyOut: string;
    net: string;
  };
  daily: Array<{
    date: string;
    moneyIn: string;
    moneyOut: string;
  }>;
}

export interface CurrencyRate {
  currencyCode: string;
  name: string;
  symbol: string;
  unitsPerUsd: string;
  usdPerUnit: string;
  updatedAt: string;
}

export interface Recipient {
  email: string;
  displayName: string;
  walletId: string;
  walletCurrency: string;
}

export interface MoneyActionPayload {
  amount: string;
  currency: string;
  description?: string;
}

export interface TransferPayload extends MoneyActionPayload {
  recipientEmail: string;
}
