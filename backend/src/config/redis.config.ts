import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

export function createRedisClient(configService: ConfigService): Redis {
  const password = configService.get<string>('REDIS_PASSWORD');

  return new Redis({
    host: configService.getOrThrow<string>('REDIS_HOST'),
    port: configService.getOrThrow<number>('REDIS_PORT'),
    db: configService.get<number>('REDIS_DB', 0),
    password: password || undefined,
    maxRetriesPerRequest: null,
  });
}
