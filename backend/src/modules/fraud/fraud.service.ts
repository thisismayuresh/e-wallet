import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Decimal } from 'decimal.js';
import { In, MoreThanOrEqual, Repository } from 'typeorm';
import {
  Transaction,
  TransactionDirection,
  TransactionStatus,
} from '@/entities/transaction.entity';

export interface FraudAssessment {
  score: number;
  reasons: string[];
  flagged: boolean;
}

interface AssessOutgoingTransactionInput {
  userId: string;
  amountUsd: string;
  dailySpentUsd: string;
  occurredAt: Date;
}

@Injectable()
export class FraudService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly configService: ConfigService,
  ) {}

  async assessOutgoingTransaction(
    input: AssessOutgoingTransactionInput,
  ): Promise<FraudAssessment> {
    const amountUsd = new Decimal(input.amountUsd);
    const highValueThresholdUsd = new Decimal(
      this.configService.getOrThrow<number>('HIGH_VALUE_THRESHOLD_USD'),
    );
    const velocityWindowMinutes = this.configService.getOrThrow<number>(
      'VELOCITY_WINDOW_MINUTES',
    );
    const velocityMaxOutgoing = this.configService.getOrThrow<number>(
      'VELOCITY_MAX_OUTGOING_TRANSACTIONS',
    );
    const highValueVelocityCount = this.configService.getOrThrow<number>(
      'HIGH_VALUE_VELOCITY_COUNT',
    );
    const dailyLimitUsd = new Decimal(
      this.configService.getOrThrow<number>('DAILY_TRANSACTION_LIMIT_USD'),
    );

    const windowStart = new Date(
      input.occurredAt.getTime() - velocityWindowMinutes * 60 * 1000,
    );
    const isHighValue = amountUsd.greaterThanOrEqualTo(highValueThresholdUsd);

    const recentOutgoingCount = await this.countRecentOutgoing(
      input.userId,
      windowStart,
    );
    const recentHighValueCount = await this.countRecentHighValue(
      input.userId,
      windowStart,
      highValueThresholdUsd,
    );

    const reasons: string[] = [];
    let score = 0;

    if (isHighValue) {
      reasons.push('HIGH_VALUE_TRANSACTION');
      score += 30;
    }

    if (
      isHighValue &&
      recentHighValueCount + 1 >= highValueVelocityCount
    ) {
      reasons.push('MULTIPLE_HIGH_VALUE_TRANSACTIONS');
      score += 40;
    }

    if (recentOutgoingCount + 1 >= velocityMaxOutgoing) {
      reasons.push('HIGH_TRANSACTION_VELOCITY');
      score += 35;
    }

    const projectedDailySpend = new Decimal(input.dailySpentUsd).plus(
      amountUsd,
    );
    const nearDailyLimitThreshold = dailyLimitUsd.times(0.8);

    if (projectedDailySpend.greaterThanOrEqualTo(nearDailyLimitThreshold)) {
      reasons.push('NEAR_DAILY_LIMIT');
      score += 10;
    }

    const capturedScore = Math.min(score, 100);

    return {
      score: capturedScore,
      reasons,
      flagged: capturedScore >= 50,
    };
  }

  private countRecentOutgoing(
    userId: string,
    windowStart: Date,
  ): Promise<number> {
    return this.transactionRepository.count({
      where: {
        userId,
        direction: TransactionDirection.DEBIT,
        status: In([
          TransactionStatus.COMPLETED,
          TransactionStatus.FLAGGED,
        ]),
        createdAt: MoreThanOrEqual(windowStart),
      },
    });
  }

  private countRecentHighValue(
    userId: string,
    windowStart: Date,
    highValueThresholdUsd: Decimal,
  ): Promise<number> {
    return this.transactionRepository
      .createQueryBuilder('entry')
      .where('entry.userId = :userId', { userId })
      .andWhere('entry.direction = :direction', {
        direction: TransactionDirection.DEBIT,
      })
      .andWhere('entry.status IN (:...statuses)', {
        statuses: [
          TransactionStatus.COMPLETED,
          TransactionStatus.FLAGGED,
        ],
      })
      .andWhere('entry.createdAt >= :windowStart', { windowStart })
      .andWhere('entry.amountInUsd >= :threshold', {
        threshold: highValueThresholdUsd.toString(),
      })
      .getCount();
  }
}
