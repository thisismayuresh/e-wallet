import { Decimal } from 'decimal.js';

export const MONEY_DECIMAL_PLACES = 2;
export const EXCHANGE_RATE_DECIMAL_PLACES = 8;

export function roundMoney(value: Decimal): Decimal {
  return value.toDecimalPlaces(MONEY_DECIMAL_PLACES, Decimal.ROUND_HALF_UP);
}

export function moneyToString(value: Decimal): string {
  return roundMoney(value).toFixed(MONEY_DECIMAL_PLACES);
}

export function rateToString(value: Decimal): string {
  return value
    .toDecimalPlaces(
      EXCHANGE_RATE_DECIMAL_PLACES,
      Decimal.ROUND_HALF_UP,
    )
    .toFixed(EXCHANGE_RATE_DECIMAL_PLACES);
}
