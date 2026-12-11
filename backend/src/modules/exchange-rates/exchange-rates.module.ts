import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExchangeRate } from '@/entities/exchange-rate.entity';
import { ExchangeRatesController } from '@/modules/exchange-rates/exchange-rates.controller';
import { ExchangeRatesService } from '@/modules/exchange-rates/exchange-rates.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExchangeRate])],
  controllers: [ExchangeRatesController],
  providers: [ExchangeRatesService],
  exports: [ExchangeRatesService],
})
export class ExchangeRatesModule {}
