import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Public } from '@/common/decorators/public.decorator';
import type { AuthUser } from '@/common/interfaces/auth-user.interface';
import { AuthService } from '@/modules/auth/auth.service';
import { LoginDto } from '@/modules/auth/dto/login.dto';
import { RegisterDto } from '@/modules/auth/dto/register.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @Throttle({
    minute: { limit: 8, ttl: 60_000 },
    hour: { limit: 40, ttl: 3_600_000 },
  })
  @ApiOperation({
    summary: 'Register a user and create their unique wallet',
  })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({
    minute: { limit: 10, ttl: 60_000 },
    hour: { limit: 60, ttl: 3_600_000 },
  })
  @ApiOperation({ summary: 'Authenticate and receive a JWT access token' })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get the authenticated user and wallet' })
  getAuthenticatedUser(@CurrentUser() currentUser: AuthUser) {
    return this.authService.getAuthenticatedProfile(currentUser.id);
  }
}
