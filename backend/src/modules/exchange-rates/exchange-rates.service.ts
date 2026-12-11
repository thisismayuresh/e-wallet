import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Decimal } from 'decimal.js';
import { Repository } from 'typeorm';
import {
  moneyToString,
  rateToString,
} from '@/common/utils/money';
import { ExchangeRate } from '@/entities/exchange-rate.entity';

export interface CurrencyRateView {
  currencyCode: string;
  name: string;
  symbol: string;
  unitsPerUsd: string;
  usdPerUnit: string;
  updatedAt: string;
}

export interface ConversionResult {
  amount: string;
  rate: string;
  fromCurrency: string;
  toCurrency: string;
}

interface CachedRates {
  loadedAt: number;
  ratesByCode: Map<string, ExchangeRate>;
}

const RATE_CACHE_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class ExchangeRatesService {
  private cachedRates: CachedRates | null = null;

  constructor(
    @InjectRepository(ExchangeRate)
    private readonly exchangeRateRepository: Repository<ExchangeRate>,
  ) {}

  async listRates(): Promise<CurrencyRateView[]> {
    const rates = await this.exchangeRateRepository.find({
      order: { currencyCode: 'ASC' },
    });

    return rates.map((rate) => {
      const unitsPerUsd = new Decimal(rate.unitsPerUsd);

      return {
        currencyCode: rate.currencyCode,
        name: rate.name,
        symbol: rate.symbol,
        unitsPerUsd: rateToString(unitsPerUsd),
        usdPerUnit: rateToString(new Decimal(1).dividedBy(unitsPerUsd)),
        updatedAt: rate.updatedAt.toISOString(),
      };
    });
  }

  async isSupportedCurrency(currencyCode: string): Promise<boolean> {
    const ratesByCode = await this.getRatesByCode();
    return ratesByCode.has(currencyCode.toUpperCase());
  }

  async convert(
    sourceAmount: string,
    sourceCurrency: string,
    targetCurrency: string,
  ): Promise<ConversionResult> {
    const exchangeRate = await this.getRate(sourceCurrency, targetCurrency);
    const convertedAmount = new Decimal(sourceAmount).times(exchangeRate);

    return {
      amount: moneyToString(convertedAmount),
      rate: rateToString(exchangeRate),
      fromCurrency: sourceCurrency.toUpperCase(),
      toCurrency: targetCurrency.toUpperCase(),
    };
  }

  async convertToUsd(
    sourceAmount: string,
    sourceCurrency: string,
  ): Promise<string> {
    const exchangeRate = await this.getRate(sourceCurrency, 'USD');
    const amountInUsd = new Decimal(sourceAmount).times(exchangeRate);

    return moneyToString(amountInUsd);
  }

  async getRate(
    sourceCurrency: string,
    targetCurrency: string,
  ): Promise<Decimal> {
    const ratesByCode = await this.getRatesByCode();
    const normalizedSource = sourceCurrency.toUpperCase();
    const normalizedTarget = targetCurrency.toUpperCase();

    const sourceRate = ratesByCode.get(normalizedSource);
    const targetRate = ratesByCode.get(normalizedTarget);

    if (!sourceRate) {
      throw new BadRequestException(
        `Currency "${normalizedSource}" is not supported.`,
      );
    }

    if (!targetRate) {
      throw new BadRequestException(
        `Currency "${normalizedTarget}" is not supported.`,
      );
    }

    if (normalizedSource === normalizedTarget) {
      return new Decimal(1);
    }

    return new Decimal(targetRate.unitsPerUsd).dividedBy(
      sourceRate.unitsPerUsd,
    );
  }

  private async getRatesByCode(): Promise<Map<string, ExchangeRate>> {
    const now = Date.now();

    if (
      this.cachedRates &&
      now - this.cachedRates.loadedAt < RATE_CACHE_TTL_MS
    ) {
      return this.cachedRates.ratesByCode;
    }

    const rates = await this.exchangeRateRepository.find();
    const ratesByCode = new Map<string, ExchangeRate>();

    for (const rate of rates) {
      ratesByCode.set(rate.currencyCode.toUpperCase(), rate);
    }

    this.cachedRates = {
      loadedAt: now,
      ratesByCode,
    };

    return ratesByCode;
  }
}
