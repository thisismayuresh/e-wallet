import type {
  Analytics,
  ApiEnvelope,
  ApiErrorPayload,
  AuthResponse,
  CurrencyRate,
  DailyLimits,
  LoginPayload,
  MoneyActionPayload,
  Recipient,
  RegisterPayload,
  TransactionFilters,
  TransactionHistory,
  TransferPayload,
  UserProfile,
  WalletSummary,
  WalletTransaction,
} from '@/types/api';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? '/api/v1';
const ACCESS_TOKEN_STORAGE_KEY = 'e-wallet.accessToken';

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: string[];

  constructor(
    message: string,
    status: number,
    code: string,
    details: string[] = [],
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredAccessToken(): string | null {
  return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function storeAccessToken(accessToken: string): void {
  window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, accessToken);
}

export function clearStoredAccessToken(): void {
  window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const accessToken = getStoredAccessToken();

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let payload: ApiEnvelope<T> | ApiErrorPayload | null = null;

  try {
    payload = (await response.json()) as ApiEnvelope<T> | ApiErrorPayload;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorPayload =
      payload && payload.success === false ? payload.error : null;

    if (response.status === 401 && accessToken) {
      window.dispatchEvent(new Event('e-wallet:unauthorized'));
    }

    throw new ApiRequestError(
      errorPayload?.message ??
        'The request could not be completed. Please try again.',
      response.status,
      errorPayload?.code ?? 'REQUEST_FAILED',
      errorPayload?.details ?? [],
    );
  }

  if (!payload || payload.success !== true) {
    throw new ApiRequestError(
      'The server returned an unexpected response.',
      response.status,
      'INVALID_RESPONSE',
    );
  }

  return payload.data;
}

function buildQueryString(
  filters: Record<string, string | number | undefined>,
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === '') {
      continue;
    }

    searchParams.set(key, String(value));
  }

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
}

function createIdempotencyKey(): string {
  return crypto.randomUUID();
}

export const api = {
  auth: {
    register(payload: RegisterPayload): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    login(payload: LoginPayload): Promise<AuthResponse> {
      return request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    me(): Promise<UserProfile> {
      return request<UserProfile>('/auth/me');
    },
  },

  wallet: {
    get(): Promise<WalletSummary> {
      return request<WalletSummary>('/wallets/me');
    },
    lookupRecipient(email: string): Promise<Recipient> {
      return request<Recipient>(
        `/wallets/lookup${buildQueryString({ email })}`,
      );
    },
  },

  transactions: {
    list(filters: TransactionFilters): Promise<TransactionHistory> {
      return request<TransactionHistory>(
        `/transactions${buildQueryString({
          page: filters.page,
          limit: filters.limit,
          type: filters.type,
          direction: filters.direction,
          status: filters.status,
          from: filters.from,
          to: filters.to,
          search: filters.search,
        })}`,
      );
    },
    getById(transactionId: string): Promise<WalletTransaction> {
      return request<WalletTransaction>(`/transactions/${transactionId}`);
    },
    fund(payload: MoneyActionPayload): Promise<WalletTransaction> {
      return request<WalletTransaction>('/transactions/fund', {
        method: 'POST',
        headers: {
          'Idempotency-Key': createIdempotencyKey(),
        },
        body: JSON.stringify(payload),
      });
    },
    withdraw(payload: MoneyActionPayload): Promise<WalletTransaction> {
      return request<WalletTransaction>('/transactions/withdraw', {
        method: 'POST',
        headers: {
          'Idempotency-Key': createIdempotencyKey(),
        },
        body: JSON.stringify(payload),
      });
    },
    transfer(payload: TransferPayload): Promise<WalletTransaction> {
      return request<WalletTransaction>('/transactions/transfer', {
        method: 'POST',
        headers: {
          'Idempotency-Key': createIdempotencyKey(),
        },
        body: JSON.stringify(payload),
      });
    },
    limits(): Promise<DailyLimits> {
      return request<DailyLimits>('/transactions/limits');
    },
    analytics(days = 7): Promise<Analytics> {
      return request<Analytics>(
        `/transactions/analytics${buildQueryString({ days })}`,
      );
    },
  },

  exchangeRates: {
    list(): Promise<CurrencyRate[]> {
      return request<CurrencyRate[]>('/exchange-rates');
    },
  },
};
