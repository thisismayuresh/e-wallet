import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExchangeRatesModule } from '@/modules/exchange-rates/exchange-rates.module';
import { FraudModule } from '@/modules/fraud/fraud.module';
import { WalletsModule } from '@/modules/wallets/wallets.module';
import { Transaction } from '@/entities/transaction.entity';
import { TransactionsController } from '@/modules/transactions/transactions.controller';
import { TransactionsService } from '@/modules/transactions/transactions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction]),
    WalletsModule,
    ExchangeRatesModule,
    FraudModule,
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
