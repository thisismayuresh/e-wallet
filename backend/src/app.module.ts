import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AllExceptionsFilter } from '@/common/filters/all-exceptions.filter';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { UserThrottlerGuard } from '@/common/guards/user-throttler.guard';
import { ResponseEnvelopeInterceptor } from '@/common/interceptors/response-envelope.interceptor';
import { validateEnvironment } from '@/config/env.validation';
import { createTypeOrmOptions } from '@/config/typeorm.config';
import { AuthModule } from '@/modules/auth/auth.module';
import { ExchangeRatesModule } from '@/modules/exchange-rates/exchange-rates.module';
import { HealthModule } from '@/modules/health/health.module';
import { TransactionsModule } from '@/modules/transactions/transactions.module';
import { UsersModule } from '@/modules/users/users.module';
import { WalletsModule } from '@/modules/wallets/wallets.module';
import { FraudModule } from '@/modules/fraud/fraud.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: createTypeOrmOptions,
    }),
    JwtModule.registerAsync({
      global: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.getOrThrow<number>(
            'JWT_EXPIRES_IN_SECONDS',
          ),
          issuer: 'e-wallet-api',
          audience: 'e-wallet-wallet',
        },
        verifyOptions: {
          issuer: 'e-wallet-api',
          audience: 'e-wallet-wallet',
        },
      }),
    }),
    ThrottlerModule.forRoot([
      {
        name: 'minute',
        ttl: 60_000,
        limit: 60,
      },
      {
        name: 'hour',
        ttl: 3_600_000,
        limit: 1000,
      },
    ]),
    AuthModule,
    UsersModule,
    WalletsModule,
    ExchangeRatesModule,
    FraudModule,
    TransactionsModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: UserThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseEnvelopeInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
