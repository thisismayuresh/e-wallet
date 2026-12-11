import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { ExchangeRatesService } from '@/modules/exchange-rates/exchange-rates.service';
import { User } from '@/entities/user.entity';
import {
  UserProfile,
  UsersService,
} from '@/modules/users/users.service';
import { LoginDto } from '@/modules/auth/dto/login.dto';
import { RegisterDto } from '@/modules/auth/dto/register.dto';

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: UserProfile;
}

const PASSWORD_SALT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly exchangeRatesService: ExchangeRatesService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const isSupported = await this.exchangeRatesService.isSupportedCurrency(
      registerDto.defaultCurrency,
    );

    if (!isSupported) {
      const supportedCurrencies =
        await this.exchangeRatesService.listRates();
      const supportedCodes = supportedCurrencies.map(
        (rate) => rate.currencyCode,
      );

      throw new BadRequestException(
        `Currency "${registerDto.defaultCurrency}" is not supported. Choose one of: ${supportedCodes.join(', ')}.`,
      );
    }

    const existingUser = await this.usersService.findByEmailForAuthentication(
      registerDto.email,
    );

    if (existingUser) {
      throw new BadRequestException(
        'An account with this email address already exists.',
      );
    }

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      PASSWORD_SALT_ROUNDS,
    );

    const user = await this.usersService.createUserWithWallet({
      email: registerDto.email,
      passwordHash,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName?.trim() || null,
      defaultCurrency: registerDto.defaultCurrency,
    });

    return this.buildAuthResponse(user);
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findByEmailForAuthentication(
      loginDto.email,
    );

    if (!user) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    return this.buildAuthResponse(user);
  }

  async getAuthenticatedProfile(userId: string): Promise<UserProfile> {
    return this.usersService.getProfileById(userId);
  }

  private async buildAuthResponse(user: User): Promise<AuthResponse> {
    const expiresIn = this.configService.getOrThrow<number>(
      'JWT_EXPIRES_IN_SECONDS',
    );
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      user: this.usersService.toProfile(user),
    };
  }
}
