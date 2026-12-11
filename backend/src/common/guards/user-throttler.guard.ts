import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  getOptionsToken,
  getStorageToken,
  ThrottlerGuard,
} from '@nestjs/throttler';
import type {
  ThrottlerModuleOptions,
  ThrottlerStorage,
} from '@nestjs/throttler';
import { Reflector } from '@nestjs/core';
import type { JwtPayload } from '@/common/interfaces/auth-user.interface';

@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  constructor(
    @Inject(getOptionsToken()) options: ThrottlerModuleOptions,
    @Inject(getStorageToken()) storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {
    super(options, storageService, reflector);
  }

  protected override async getTracker(request: Record<string, any>) {
    const cachedTracker = request.ewalletThrottleTracker;

    if (typeof cachedTracker === 'string') {
      return cachedTracker;
    }

    const trackedSubject = await this.resolveTrackedSubject(request);
    request.ewalletThrottleTracker = trackedSubject;
    return trackedSubject;
  }

  private async resolveTrackedSubject(
    request: Record<string, any>,
  ): Promise<string> {
    const authorizationHeader = request.headers?.authorization;

    if (
      typeof authorizationHeader === 'string' &&
      authorizationHeader.startsWith('Bearer ')
    ) {
      const accessToken = authorizationHeader.slice('Bearer '.length);

      try {
        const payload =
          await this.jwtService.verifyAsync<JwtPayload>(accessToken);

        if (payload.sub) {
          return `user:${payload.sub}`;
        }
      } catch {
        // Invalid tokens are still rate limited by client address.
      }
    }

    const clientAddress =
      request.ip ?? request.socket?.remoteAddress ?? 'unknown-client';

    return `ip:${clientAddress}`;
  }
}
