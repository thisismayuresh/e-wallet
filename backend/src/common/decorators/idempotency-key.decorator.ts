import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';

export const IdempotencyKey = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | null => {
    const request = context.switchToHttp().getRequest();
    const rawKey = request.headers['idempotency-key'];

    if (typeof rawKey !== 'string' || rawKey.trim().length === 0) {
      return null;
    }

    const idempotencyKey = rawKey.trim();

    if (idempotencyKey.length > 100) {
      throw new BadRequestException(
        'Idempotency-Key must be 100 characters or fewer.',
      );
    }

    return idempotencyKey;
  },
);
