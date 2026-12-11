import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from '@/entities/transaction.entity';
import { FraudService } from '@/modules/fraud/fraud.service';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction])],
  providers: [FraudService],
  exports: [FraudService],
})
export class FraudModule {}
