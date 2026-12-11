import { Module } from '@nestjs/common';
import { ExchangeRatesModule } from '@/modules/exchange-rates/exchange-rates.module';
import { UsersModule } from '@/modules/users/users.module';
import { AuthController } from '@/modules/auth/auth.controller';
import { AuthService } from '@/modules/auth/auth.service';

@Module({
  imports: [UsersModule, ExchangeRatesModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
