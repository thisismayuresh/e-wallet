import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { InitialSchema1720000000000 } from '@/database/migrations/1720000000000-initial-schema';
import { CreateOrders1720000000001 } from '@/database/migrations/1720000000001-create-orders';
import { AddOrderFields1720000000002 } from '@/database/migrations/1720000000002-add-order-fields';

export function createTypeOrmOptions(
  configService: ConfigService,
): TypeOrmModuleOptions {
  const shouldUseSsl = configService.get<boolean>('DATABASE_SSL', false);

  return {
    type: 'postgres',
    host: configService.getOrThrow<string>('DATABASE_HOST'),
    port: configService.getOrThrow<number>('DATABASE_PORT'),
    database: configService.getOrThrow<string>('DATABASE_NAME'),
    username: configService.getOrThrow<string>('DATABASE_USER'),
    password: configService.getOrThrow<string>('DATABASE_PASSWORD'),
    autoLoadEntities: true,
    synchronize: false,
    migrationsRun: configService.get<boolean>('DATABASE_MIGRATIONS_RUN', true),
    migrations: [
      InitialSchema1720000000000,
      CreateOrders1720000000001,
      AddOrderFields1720000000002,
    ],
    namingStrategy: new SnakeNamingStrategy(),
    ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
    retryAttempts: 10,
    retryDelay: 3000,
  };
}
