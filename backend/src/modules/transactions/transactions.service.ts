import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Decimal } from 'decimal.js';
import { randomBytes } from 'node:crypto';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import {
  buildPaginationMeta,
  PaginationMeta,
} from '@/common/utils/pagination';
import {
  moneyToString,
  roundMoney,
} from '@/common/utils/money';
import {
  ExchangeRatesService,
} from '@/modules/exchange-rates/exchange-rates.service';
import {
  FraudAssessment,
  FraudService,
} from '@/modules/fraud/fraud.service';
import { Wallet } from '@/entities/wallet.entity';
import { WalletsService } from '@/modules/wallets/wallets.service';
import { AnalyticsQueryDto } from '@/modules/transactions/dto/analytics-query.dto';
import { FundWalletDto } from '@/modules/transactions/dto/fund-wallet.dto';
import { TransactionQueryDto } from '@/modules/transactions/dto/transaction-query.dto';
import { TransferFundsDto } from '@/modules/transactions/dto/transfer-funds.dto';
import { WithdrawFundsDto } from '@/modules/transactions/dto/withdraw-funds.dto';
import {
  Transaction,
  TransactionDirection,
  TransactionStatus,
  TransactionType,
} from '@/entities/transaction.entity';

export interface CounterpartySummary {
  email: string;
  displayName: string;
  walletCurrency: string;
}

export interface TransactionView {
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
  counterparty: CounterpartySummary | null;
  fraud: {
    score: number;
    reasons: string[];
    flagged: boolean;
  };
  createdAt: string;
}

export interface TransactionHistoryResponse {
  items: TransactionView[];
  meta: PaginationMeta;
}

export interface DailyLimitView {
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

export interface DailyActivity {
  date: string;
  moneyIn: string;
  moneyOut: string;
}

export interface AnalyticsView {
  currency: string;
  periodDays: number;
  totals: {
    moneyIn: string;
    moneyOut: string;
    net: string;
  };
  daily: DailyActivity[];
}

const MAX_TRANSACTION_AMOUNT = new Decimal(1_000_000);

@Injectable()
export class TransactionsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly walletsService: WalletsService,
    private readonly exchangeRatesService: ExchangeRatesService,
    private readonly fraudService: FraudService,
    private readonly configService: ConfigService,
  ) {}

  async fundWallet(
    userId: string,
    fundDto: FundWalletDto,
    idempotencyKey: string | null,
  ): Promise<TransactionView> {
    const requestedAmount = this.parseRequestedAmount(fundDto.amount);

    return this.executeWithIdempotency(
      userId,
      idempotencyKey,
      async () => {
        const transaction = await this.dataSource.transaction(
          async (manager) => {
            const wallet = await this.walletsService.lockWalletByUserId(
              manager,
              userId,
            );
            const conversion = await this.exchangeRatesService.convert(
              requestedAmount.toString(),
              fundDto.currency,
              wallet.currency,
            );
            const amountInUsd = await this.exchangeRatesService.convertToUsd(
              requestedAmount.toString(),
              fundDto.currency,
            );

            const balanceBefore = new Decimal(wallet.balance);
            const balanceAfter = roundMoney(
              balanceBefore.plus(conversion.amount),
            );

            wallet.balance = moneyToString(balanceAfter);
            await manager.save(wallet);

            const createdTransaction =
              this.transactionRepository.create({
                userId,
                walletId: wallet.id,
                counterpartyWalletId: null,
                type: TransactionType.FUNDING,
                direction: TransactionDirection.CREDIT,
                status: TransactionStatus.COMPLETED,
                amount: conversion.amount,
                currency: wallet.currency,
                sourceAmount: moneyToString(requestedAmount),
                sourceCurrency: fundDto.currency,
                exchangeRate: conversion.rate,
                amountInUsd,
                balanceBefore: moneyToString(balanceBefore),
                balanceAfter: moneyToString(balanceAfter),
                reference: this.generateReference('FND'),
                idempotencyKey,
                description:
                  fundDto.description?.trim() || 'Wallet funding',
                fraudScore: 0,
                fraudReasons: [],
              });

            return manager.save(createdTransaction);
          },
        );

        return this.toTransactionView(transaction);
      },
    );
  }

  async withdrawFunds(
    userId: string,
    withdrawDto: WithdrawFundsDto,
    idempotencyKey: string | null,
  ): Promise<TransactionView> {
    const requestedAmount = this.parseRequestedAmount(withdrawDto.amount);

    return this.executeWithIdempotency(
      userId,
      idempotencyKey,
      async () => {
        const transaction = await this.dataSource.transaction(
          async (manager) => {
            const transactionTime = new Date();
            const wallet = await this.walletsService.lockWalletByUserId(
              manager,
              userId,
            );
            const conversion = await this.exchangeRatesService.convert(
              requestedAmount.toString(),
              withdrawDto.currency,
              wallet.currency,
            );
            const amountInUsd = await this.exchangeRatesService.convertToUsd(
              requestedAmount.toString(),
              withdrawDto.currency,
            );
            const dailySpentUsd = await this.getDailySpentUsd(
              manager,
              userId,
              transactionTime,
            );

            this.assertWithinDailyLimit(dailySpentUsd, amountInUsd);
            this.assertSufficientFunds(wallet, conversion.amount);

            const fraudAssessment =
              await this.fraudService.assessOutgoingTransaction({
                userId,
                amountUsd: amountInUsd,
                dailySpentUsd: moneyToString(dailySpentUsd),
                occurredAt: transactionTime,
              });

            const balanceBefore = new Decimal(wallet.balance);
            const balanceAfter = roundMoney(
              balanceBefore.minus(conversion.amount),
            );

            wallet.balance = moneyToString(balanceAfter);
            await manager.save(wallet);

            const createdTransaction =
              this.transactionRepository.create({
                userId,
                walletId: wallet.id,
                counterpartyWalletId: null,
                type: TransactionType.WITHDRAWAL,
                direction: TransactionDirection.DEBIT,
                status: this.statusForFraudAssessment(fraudAssessment),
                amount: conversion.amount,
                currency: wallet.currency,
                sourceAmount: moneyToString(requestedAmount),
                sourceCurrency: withdrawDto.currency,
                exchangeRate: conversion.rate,
                amountInUsd,
                balanceBefore: moneyToString(balanceBefore),
                balanceAfter: moneyToString(balanceAfter),
                reference: this.generateReference('WTH'),
                idempotencyKey,
                description:
                  withdrawDto.description?.trim() || 'Wallet withdrawal',
                fraudScore: fraudAssessment.score,
                fraudReasons: fraudAssessment.reasons,
              });

            return manager.save(createdTransaction);
          },
        );

        return this.toTransactionView(transaction);
      },
    );
  }

  async transferFunds(
    userId: string,
    senderEmail: string,
    transferDto: TransferFundsDto,
    idempotencyKey: string | null,
  ): Promise<TransactionView> {
    const requestedAmount = this.parseRequestedAmount(transferDto.amount);

    return this.executeWithIdempotency(
      userId,
      idempotencyKey,
      async () => {
        const senderWallet = await this.walletsService.getWalletByUserId(
          userId,
        );
        const recipient = await this.walletsService.findRecipientByEmail(
          transferDto.recipientEmail,
        );

        if (senderWallet.id === recipient.walletId) {
          throw new BadRequestException(
            'You cannot transfer funds to your own wallet.',
          );
        }

        const transferResult = await this.dataSource.transaction(
          async (manager) => {
            const transactionTime = new Date();
            const lockedWallets = await this.walletsService.lockWalletsByIds(
              manager,
              [senderWallet.id, recipient.walletId],
            );
            const lockedSenderWallet = lockedWallets.get(
              senderWallet.id,
            );
            const lockedRecipientWallet = lockedWallets.get(
              recipient.walletId,
            );

            if (!lockedSenderWallet || !lockedRecipientWallet) {
              throw new NotFoundException(
                'A wallet involved in this transfer is no longer available.',
              );
            }

            const senderConversion =
              await this.exchangeRatesService.convert(
                requestedAmount.toString(),
                transferDto.currency,
                lockedSenderWallet.currency,
              );
            const recipientConversion =
              await this.exchangeRatesService.convert(
                requestedAmount.toString(),
                transferDto.currency,
                lockedRecipientWallet.currency,
              );
            const amountInUsd =
              await this.exchangeRatesService.convertToUsd(
                requestedAmount.toString(),
                transferDto.currency,
              );
            const dailySpentUsd = await this.getDailySpentUsd(
              manager,
              userId,
              transactionTime,
            );

            this.assertWithinDailyLimit(dailySpentUsd, amountInUsd);
            this.assertSufficientFunds(
              lockedSenderWallet,
              senderConversion.amount,
            );

            const fraudAssessment =
              await this.fraudService.assessOutgoingTransaction({
                userId,
                amountUsd: amountInUsd,
                dailySpentUsd: moneyToString(dailySpentUsd),
                occurredAt: transactionTime,
              });
            const transactionStatus =
              this.statusForFraudAssessment(fraudAssessment);

            const senderBalanceBefore = new Decimal(
              lockedSenderWallet.balance,
            );
            const senderBalanceAfter = roundMoney(
              senderBalanceBefore.minus(senderConversion.amount),
            );
            const recipientBalanceBefore = new Decimal(
              lockedRecipientWallet.balance,
            );
            const recipientBalanceAfter = roundMoney(
              recipientBalanceBefore.plus(recipientConversion.amount),
            );

            lockedSenderWallet.balance = moneyToString(
              senderBalanceAfter,
            );
            lockedRecipientWallet.balance = moneyToString(
              recipientBalanceAfter,
            );

            await manager.save([
              lockedSenderWallet,
              lockedRecipientWallet,
            ]);

            const transferReference = this.generateReference('TRF');
            const senderDescription =
              transferDto.description?.trim() ||
              `Transfer to ${recipient.email}`;
            const recipientDescription =
              transferDto.description?.trim() ||
              `Transfer from ${senderEmail}`;

            const senderTransaction =
              this.transactionRepository.create({
                userId,
                walletId: lockedSenderWallet.id,
                counterpartyWalletId: lockedRecipientWallet.id,
                type: TransactionType.TRANSFER_OUT,
                direction: TransactionDirection.DEBIT,
                status: transactionStatus,
                amount: senderConversion.amount,
                currency: lockedSenderWallet.currency,
                sourceAmount: moneyToString(requestedAmount),
                sourceCurrency: transferDto.currency,
                exchangeRate: senderConversion.rate,
                amountInUsd,
                balanceBefore: moneyToString(senderBalanceBefore),
                balanceAfter: moneyToString(senderBalanceAfter),
                reference: transferReference,
                idempotencyKey,
                description: senderDescription,
                fraudScore: fraudAssessment.score,
                fraudReasons: fraudAssessment.reasons,
              });

            const recipientTransaction =
              this.transactionRepository.create({
                userId: lockedRecipientWallet.userId,
                walletId: lockedRecipientWallet.id,
                counterpartyWalletId: lockedSenderWallet.id,
                type: TransactionType.TRANSFER_IN,
                direction: TransactionDirection.CREDIT,
                status: transactionStatus,
                amount: recipientConversion.amount,
                currency: lockedRecipientWallet.currency,
                sourceAmount: moneyToString(requestedAmount),
                sourceCurrency: transferDto.currency,
                exchangeRate: recipientConversion.rate,
                amountInUsd,
                balanceBefore: moneyToString(recipientBalanceBefore),
                balanceAfter: moneyToString(recipientBalanceAfter),
                reference: transferReference,
                idempotencyKey: null,
                description: recipientDescription,
                fraudScore: fraudAssessment.score,
                fraudReasons: fraudAssessment.reasons,
              });

            const savedTransactions = await manager.save([
              senderTransaction,
              recipientTransaction,
            ]);

            return {
              senderTransaction: savedTransactions[0],
              counterparty: {
                email: recipient.email,
                displayName: recipient.displayName,
                walletCurrency: recipient.walletCurrency,
              },
            };
          },
        );

        return this.toTransactionView(
          transferResult.senderTransaction,
          transferResult.counterparty,
        );
      },
    );
  }

  async getTransactionHistory(
    userId: string,
    query: TransactionQueryDto,
  ): Promise<TransactionHistoryResponse> {
    const queryBuilder = this.transactionRepository
      .createQueryBuilder('entry')
      .leftJoinAndSelect('entry.counterpartyWallet', 'counterpartyWallet')
      .leftJoinAndSelect('counterpartyWallet.user', 'counterpartyUser')
      .where('entry.userId = :userId', { userId });

    if (query.type) {
      queryBuilder.andWhere('entry.type = :type', { type: query.type });
    }

    if (query.direction) {
      queryBuilder.andWhere('entry.direction = :direction', {
        direction: query.direction,
      });
    }

    if (query.status) {
      queryBuilder.andWhere('entry.status = :status', {
        status: query.status,
      });
    }

    if (query.from) {
      queryBuilder.andWhere('entry.createdAt >= :from', {
        from: new Date(query.from),
      });
    }

    if (query.to) {
      queryBuilder.andWhere('entry.createdAt <= :to', {
        to: new Date(query.to),
      });
    }

    if (query.search) {
      const searchPattern = `%${query.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        `(LOWER(entry.description) LIKE :searchPattern
          OR LOWER(entry.reference) LIKE :searchPattern
          OR LOWER(counterpartyUser.email) LIKE :searchPattern)`,
        { searchPattern },
      );
    }

    queryBuilder
      .orderBy('entry.createdAt', 'DESC')
      .addOrderBy('entry.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [transactions, total] = await queryBuilder.getManyAndCount();

    return {
      items: transactions.map((transaction) =>
        this.toTransactionView(transaction),
      ),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async getTransactionById(
    userId: string,
    transactionId: string,
  ): Promise<TransactionView> {
    const transaction = await this.transactionRepository.findOne({
      where: {
        id: transactionId,
        userId,
      },
      relations: {
        counterpartyWallet: {
          user: true,
        },
      },
    });

    if (!transaction) {
      throw new NotFoundException(
        'Transaction not found for this account.',
      );
    }

    return this.toTransactionView(transaction);
  }

  async getDailyLimitStatus(userId: string): Promise<DailyLimitView> {
    const now = new Date();
    const dailySpentUsd = await this.getDailySpentUsd(
      this.dataSource.manager,
      userId,
      now,
    );
    const limitUsd = this.getDailyLimitUsd();
    const remainingUsd = Decimal.max(limitUsd.minus(dailySpentUsd), 0);
    const percentUsed = limitUsd.isZero()
      ? 0
      : Number(
          dailySpentUsd
            .dividedBy(limitUsd)
            .times(100)
            .toDecimalPlaces(1)
            .toString(),
        );

    return {
      currency: 'USD',
      limitUsd: moneyToString(limitUsd),
      spentUsd: moneyToString(dailySpentUsd),
      remainingUsd: moneyToString(remainingUsd),
      percentUsed,
      resetsAt: this.getNextUtcDayStart(now).toISOString(),
      fraudPolicy: {
        highValueThresholdUsd: moneyToString(
          new Decimal(
            this.configService.getOrThrow<number>(
              'HIGH_VALUE_THRESHOLD_USD',
            ),
          ),
        ),
        velocityWindowMinutes: this.configService.getOrThrow<number>(
          'VELOCITY_WINDOW_MINUTES',
        ),
        velocityMaxOutgoingTransactions:
          this.configService.getOrThrow<number>(
            'VELOCITY_MAX_OUTGOING_TRANSACTIONS',
          ),
        highValueVelocityCount: this.configService.getOrThrow<number>(
          'HIGH_VALUE_VELOCITY_COUNT',
        ),
      },
    };
  }

  async getAnalytics(
    userId: string,
    query: AnalyticsQueryDto,
  ): Promise<AnalyticsView> {
    const wallet = await this.walletsService.getWalletByUserId(userId);
    const now = new Date();
    const firstDayStart = this.getUtcDayStart(
      new Date(now.getTime() - (query.days - 1) * 24 * 60 * 60 * 1000),
    );

    const entries = await this.transactionRepository
      .createQueryBuilder('entry')
      .select([
        'entry.id',
        'entry.direction',
        'entry.amount',
        'entry.createdAt',
      ])
      .where('entry.userId = :userId', { userId })
      .andWhere('entry.createdAt >= :firstDayStart', { firstDayStart })
      .orderBy('entry.createdAt', 'ASC')
      .getMany();

    const dailyMoneyIn = new Map<string, Decimal>();
    const dailyMoneyOut = new Map<string, Decimal>();
    let totalMoneyIn = new Decimal(0);
    let totalMoneyOut = new Decimal(0);

    for (const entry of entries) {
      const dateKey = this.getUtcDateKey(entry.createdAt);
      const entryAmount = new Decimal(entry.amount);

      if (entry.direction === TransactionDirection.CREDIT) {
        totalMoneyIn = totalMoneyIn.plus(entryAmount);
        dailyMoneyIn.set(
          dateKey,
          (dailyMoneyIn.get(dateKey) ?? new Decimal(0)).plus(entryAmount),
        );
      } else {
        totalMoneyOut = totalMoneyOut.plus(entryAmount);
        dailyMoneyOut.set(
          dateKey,
          (dailyMoneyOut.get(dateKey) ?? new Decimal(0)).plus(entryAmount),
        );
      }
    }

    const daily: DailyActivity[] = [];

    for (let offset = query.days - 1; offset >= 0; offset -= 1) {
      const day = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
      const dateKey = this.getUtcDateKey(day);

      daily.push({
        date: dateKey,
        moneyIn: moneyToString(
          dailyMoneyIn.get(dateKey) ?? new Decimal(0),
        ),
        moneyOut: moneyToString(
          dailyMoneyOut.get(dateKey) ?? new Decimal(0),
        ),
      });
    }

    return {
      currency: wallet.currency,
      periodDays: query.days,
      totals: {
        moneyIn: moneyToString(totalMoneyIn),
        moneyOut: moneyToString(totalMoneyOut),
        net: moneyToString(totalMoneyIn.minus(totalMoneyOut)),
      },
      daily,
    };
  }

  private async executeWithIdempotency(
    userId: string,
    idempotencyKey: string | null,
    operation: () => Promise<TransactionView>,
  ): Promise<TransactionView> {
    const existingTransaction = await this.findByIdempotencyKey(
      userId,
      idempotencyKey,
    );

    if (existingTransaction) {
      return existingTransaction;
    }

    try {
      return await operation();
    } catch (error) {
      if (
        !idempotencyKey ||
        !(error instanceof QueryFailedError) ||
        error.driverError?.code !== '23505'
      ) {
        throw error;
      }

      const concurrentTransaction = await this.findByIdempotencyKey(
        userId,
        idempotencyKey,
      );

      if (concurrentTransaction) {
        return concurrentTransaction;
      }

      throw error;
    }
  }

  private async findByIdempotencyKey(
    userId: string,
    idempotencyKey: string | null,
  ): Promise<TransactionView | null> {
    if (!idempotencyKey) {
      return null;
    }

    const existingTransaction = await this.transactionRepository.findOne({
      where: {
        userId,
        idempotencyKey,
      },
      relations: {
        counterpartyWallet: {
          user: true,
        },
      },
    });

    if (!existingTransaction) {
      return null;
    }

    return this.toTransactionView(existingTransaction);
  }

  private parseRequestedAmount(rawAmount: string): Decimal {
    const amount = new Decimal(rawAmount);

    if (!amount.isFinite() || amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException(
        'Amount must be greater than zero.',
      );
    }

    if (amount.greaterThan(MAX_TRANSACTION_AMOUNT)) {
      throw new BadRequestException(
        `Amount cannot exceed ${moneyToString(MAX_TRANSACTION_AMOUNT)} per transaction.`,
      );
    }

    return amount;
  }

  private assertWithinDailyLimit(
    dailySpentUsd: Decimal,
    amountInUsd: string,
  ): void {
    const dailyLimitUsd = this.getDailyLimitUsd();
    const remainingTodayUsd = Decimal.max(
      dailyLimitUsd.minus(dailySpentUsd),
      0,
    );
    const requestedUsd = new Decimal(amountInUsd);

    if (requestedUsd.greaterThan(remainingTodayUsd)) {
      throw new ForbiddenException(
        `This transaction would exceed your daily outgoing limit of $${moneyToString(dailyLimitUsd)}. $${moneyToString(remainingTodayUsd)} remains for today (UTC).`,
      );
    }
  }

  private assertSufficientFunds(
    wallet: Wallet,
    requiredAmount: string,
  ): void {
    const walletBalance = new Decimal(wallet.balance);
    const requestedAmount = new Decimal(requiredAmount);

    if (requestedAmount.greaterThan(walletBalance)) {
      throw new BadRequestException(
        `Insufficient funds. Your ${wallet.currency} wallet balance is ${wallet.balance}.`,
      );
    }
  }

  private async getDailySpentUsd(
    manager: EntityManager,
    userId: string,
    now: Date,
  ): Promise<Decimal> {
    const dayStart = this.getUtcDayStart(now);
    const usage = await manager
      .getRepository(Transaction)
      .createQueryBuilder('entry')
      .select('COALESCE(SUM(entry.amountInUsd), 0)', 'total')
      .where('entry.userId = :userId', { userId })
      .andWhere('entry.direction = :direction', {
        direction: TransactionDirection.DEBIT,
      })
      .andWhere('entry.createdAt >= :dayStart', { dayStart })
      .andWhere('entry.status IN (:...statuses)', {
        statuses: [
          TransactionStatus.COMPLETED,
          TransactionStatus.FLAGGED,
        ],
      })
      .getRawOne<{ total: string }>();

    return new Decimal(usage?.total ?? 0);
  }

  private getDailyLimitUsd(): Decimal {
    return new Decimal(
      this.configService.getOrThrow<number>(
        'DAILY_TRANSACTION_LIMIT_USD',
      ),
    );
  }

  private getUtcDayStart(date: Date): Date {
    return new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate(),
      ),
    );
  }

  private getNextUtcDayStart(date: Date): Date {
    const dayStart = this.getUtcDayStart(date);
    return new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  }

  private getUtcDateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private generateReference(prefix: string): string {
    const datePart = new Date()
      .toISOString()
      .slice(0, 10)
      .replaceAll('-', '');
    const randomPart = randomBytes(3).toString('hex').toUpperCase();
    return `${prefix}-${datePart}-${randomPart}`;
  }

  private statusForFraudAssessment(
    assessment: FraudAssessment,
  ): TransactionStatus {
    if (assessment.flagged) {
      return TransactionStatus.FLAGGED;
    }

    return TransactionStatus.COMPLETED;
  }

  private toTransactionView(
    transaction: Transaction,
    explicitCounterparty?: CounterpartySummary,
  ): TransactionView {
    const counterparty =
      explicitCounterparty ?? this.readCounterparty(transaction);

    return {
      id: transaction.id,
      reference: transaction.reference,
      type: transaction.type,
      direction: transaction.direction,
      status: transaction.status,
      amount: transaction.amount,
      currency: transaction.currency,
      sourceAmount: transaction.sourceAmount,
      sourceCurrency: transaction.sourceCurrency,
      exchangeRate: transaction.exchangeRate,
      amountInUsd: transaction.amountInUsd,
      balanceBefore: transaction.balanceBefore,
      balanceAfter: transaction.balanceAfter,
      description: transaction.description,
      counterparty,
      fraud: {
        score: transaction.fraudScore,
        reasons: transaction.fraudReasons ?? [],
        flagged: transaction.status === TransactionStatus.FLAGGED,
      },
      createdAt: transaction.createdAt.toISOString(),
    };
  }

  private readCounterparty(
    transaction: Transaction,
  ): CounterpartySummary | null {
    const counterpartyWallet = transaction.counterpartyWallet;
    const counterpartyUser = counterpartyWallet?.user;

    if (!counterpartyWallet || !counterpartyUser) {
      return null;
    }

    const displayNameParts = [
      counterpartyUser.firstName,
      counterpartyUser.lastName,
    ].filter((namePart): namePart is string => Boolean(namePart));

    return {
      email: counterpartyUser.email,
      displayName: displayNameParts.join(' ') || counterpartyUser.email,
      walletCurrency: counterpartyWallet.currency,
    };
  }
}
