import { BadRequestException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExchangeRate } from '@/entities/exchange-rate.entity';
import { ExchangeRatesService } from '@/modules/exchange-rates/exchange-rates.service';

const rates: ExchangeRate[] = [
  {
    currencyCode: 'EUR',
    name: 'Euro',
    symbol: '€',
    unitsPerUsd: '0.92000000',
    updatedAt: new Date('2026-12-11T10:00:00.000Z'),
  },
  {
    currencyCode: 'GBP',
    name: 'British Pound',
    symbol: '£',
    unitsPerUsd: '0.79000000',
    updatedAt: new Date('2026-12-11T10:00:00.000Z'),
  },
  {
    currencyCode: 'USD',
    name: 'US Dollar',
    symbol: '$',
    unitsPerUsd: '1.00000000',
    updatedAt: new Date('2026-12-11T10:00:00.000Z'),
  },
];

describe('ExchangeRatesService', () => {
  let service: ExchangeRatesService;
  let find: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    find = vi.fn().mockResolvedValue(rates);
    const repository = { find } as unknown as Repository<ExchangeRate>;
    service = new ExchangeRatesService(repository);
  });

  it('lists currencies with inverse rates', async () => {
    const result = await service.listRates();

    expect(result).toHaveLength(3);
    expect(result.find((rate) => rate.currencyCode === 'EUR')).toEqual({
      currencyCode: 'EUR',
      name: 'Euro',
      symbol: '€',
      unitsPerUsd: '0.92000000',
      usdPerUnit: '1.08695652',
      updatedAt: '2026-12-11T10:00:00.000Z',
    });
  });

  it('converts between two non-USD currencies', async () => {
    const result = await service.convert('100.00', 'EUR', 'GBP');

    expect(result).toEqual({
      amount: '85.87',
      rate: '0.85869565',
      fromCurrency: 'EUR',
      toCurrency: 'GBP',
    });
  });

  it('converts a currency into USD', async () => {
    await expect(service.convertToUsd('100.00', 'EUR')).resolves.toBe(
      '108.70',
    );
  });

  it('returns an identity rate for same-currency conversions', async () => {
    const rate = await service.getRate('usd', 'USD');

    expect(rate.toString()).toBe('1');
  });

  it('rejects unsupported currencies', async () => {
    await expect(
      service.convert('100.00', 'EUR', 'JPY'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
