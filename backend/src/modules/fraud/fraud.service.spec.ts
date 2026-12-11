import { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Transaction,
} from '@/entities/transaction.entity';
import { FraudService } from '@/modules/fraud/fraud.service';

const configValues: Record<string, number> = {
  HIGH_VALUE_THRESHOLD_USD: 2500,
  VELOCITY_WINDOW_MINUTES: 10,
  VELOCITY_MAX_OUTGOING_TRANSACTIONS: 5,
  HIGH_VALUE_VELOCITY_COUNT: 3,
  DAILY_TRANSACTION_LIMIT_USD: 10000,
};

describe('FraudService', () => {
  let service: FraudService;
  let countRecentOutgoing: ReturnType<typeof vi.fn>;
  let countRecentHighValue: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    countRecentOutgoing = vi.fn().mockResolvedValue(0);
    countRecentHighValue = vi.fn().mockResolvedValue(0);

    const queryBuilder = {
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getCount: countRecentHighValue,
    };
    const transactionRepository = {
      count: countRecentOutgoing,
      createQueryBuilder: vi.fn().mockReturnValue(queryBuilder),
    } as unknown as Repository<Transaction>;
    const configService = {
      getOrThrow: vi.fn((key: string) => configValues[key]),
    } as unknown as ConfigService;

    service = new FraudService(transactionRepository, configService);
  });

  it('scores a high-value transfer without flagging it', async () => {
    const assessment = await service.assessOutgoingTransaction({
      userId: 'user-1',
      amountUsd: '2600.00',
      dailySpentUsd: '0',
      occurredAt: new Date('2026-12-11T10:00:00.000Z'),
    });

    expect(assessment).toEqual({
      score: 30,
      reasons: ['HIGH_VALUE_TRANSACTION'],
      flagged: false,
    });
  });

  it('flags rapid high-value transfers with the expected reasons', async () => {
    countRecentOutgoing.mockResolvedValue(4);
    countRecentHighValue.mockResolvedValue(2);

    const assessment = await service.assessOutgoingTransaction({
      userId: 'user-1',
      amountUsd: '2600.00',
      dailySpentUsd: '7000.00',
      occurredAt: new Date('2026-12-11T10:00:00.000Z'),
    });

    expect(assessment.score).toBe(100);
    expect(assessment.flagged).toBe(true);
    expect(assessment.reasons).toEqual([
      'HIGH_VALUE_TRANSACTION',
      'MULTIPLE_HIGH_VALUE_TRANSACTIONS',
      'HIGH_TRANSACTION_VELOCITY',
      'NEAR_DAILY_LIMIT',
    ]);
    expect(countRecentOutgoing).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 'user-1',
          direction: 'DEBIT',
        }),
      }),
    );
  });

  it('leaves small transfers unscored', async () => {
    const assessment = await service.assessOutgoingTransaction({
      userId: 'user-1',
      amountUsd: '100.00',
      dailySpentUsd: '0',
      occurredAt: new Date('2026-12-11T10:00:00.000Z'),
    });

    expect(assessment).toEqual({
      score: 0,
      reasons: [],
      flagged: false,
    });
  });
});
