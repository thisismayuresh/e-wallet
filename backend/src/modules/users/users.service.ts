import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { User } from '@/entities/user.entity';
import { Wallet } from '@/entities/wallet.entity';

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string | null;
  defaultCurrency: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  createdAt: string;
  wallet: {
    id: string;
    currency: string;
    balance: string;
  };
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  async createUserWithWallet(input: CreateUserInput): Promise<User> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const userRepository = manager.getRepository(User);
        const walletRepository = manager.getRepository(Wallet);

        const user = userRepository.create({
          email: input.email,
          passwordHash: input.passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
        });

        const savedUser = await userRepository.save(user);

        const wallet = walletRepository.create({
          userId: savedUser.id,
          currency: input.defaultCurrency,
          balance: '0.00',
        });

        await walletRepository.save(wallet);

        return userRepository.findOneOrFail({
          where: { id: savedUser.id },
          relations: { wallet: true },
        });
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException(
          'An account with this email address already exists.',
        );
      }

      throw error;
    }
  }

  async findByEmailForAuthentication(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .leftJoinAndSelect('user.wallet', 'wallet')
      .where('LOWER(user.email) = :email', {
        email: email.trim().toLowerCase(),
      })
      .getOne();
  }

  async findByIdWithWallet(userId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id: userId },
      relations: { wallet: true },
    });
  }

  async getProfileById(userId: string): Promise<UserProfile> {
    const user = await this.findByIdWithWallet(userId);

    if (!user) {
      throw new UnauthorizedException(
        'Your account could not be found. Please sign in again.',
      );
    }

    return this.toProfile(user);
  }

  toProfile(user: User): UserProfile {
    if (!user.wallet) {
      throw new UnauthorizedException(
        'Your wallet is not available. Please contact support.',
      );
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      createdAt: user.createdAt.toISOString(),
      wallet: {
        id: user.wallet.id,
        currency: user.wallet.currency,
        balance: user.wallet.balance,
      },
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    return error.driverError?.code === '23505';
  }
}
