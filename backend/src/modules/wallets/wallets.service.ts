import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Wallet } from '@/entities/wallet.entity';

export interface WalletView {
  id: string;
  currency: string;
  balance: string;
  createdAt: string;
}

export interface RecipientView {
  email: string;
  displayName: string;
  walletId: string;
  walletCurrency: string;
}

@Injectable()
export class WalletsService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
  ) {}

  async getWalletByUserId(userId: string): Promise<Wallet> {
    const wallet = await this.walletRepository.findOne({
      where: { userId },
    });

    if (!wallet) {
      throw new NotFoundException(
        'No wallet was found for this account.',
      );
    }

    return wallet;
  }

  async getWalletViewByUserId(userId: string): Promise<WalletView> {
    const wallet = await this.getWalletByUserId(userId);

    return {
      id: wallet.id,
      currency: wallet.currency,
      balance: wallet.balance,
      createdAt: wallet.createdAt.toISOString(),
    };
  }

  async findRecipientByEmail(email: string): Promise<RecipientView> {
    const wallet = await this.walletRepository
      .createQueryBuilder('wallet')
      .innerJoinAndSelect('wallet.user', 'user')
      .where('LOWER(user.email) = :email', {
        email: email.trim().toLowerCase(),
      })
      .getOne();

    if (!wallet) {
      throw new NotFoundException(
        `No e-wallet wallet was found for ${email}.`,
      );
    }

    const displayName = [wallet.user.firstName, wallet.user.lastName]
      .filter((namePart): namePart is string => Boolean(namePart))
      .join(' ');

    return {
      email: wallet.user.email,
      displayName: displayName || wallet.user.email,
      walletId: wallet.id,
      walletCurrency: wallet.currency,
    };
  }

  async lockWalletByUserId(
    manager: EntityManager,
    userId: string,
  ): Promise<Wallet> {
    const wallet = await manager.getRepository(Wallet).findOne({
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!wallet) {
      throw new NotFoundException(
        'No wallet was found for this account.',
      );
    }

    return wallet;
  }

  async lockWalletsByIds(
    manager: EntityManager,
    walletIds: string[],
  ): Promise<Map<string, Wallet>> {
    const sortedWalletIds = Array.from(new Set(walletIds)).sort();

    const wallets = await manager
      .getRepository(Wallet)
      .createQueryBuilder('wallet')
      .setLock('pessimistic_write')
      .where('wallet.id IN (:...walletIds)', {
        walletIds: sortedWalletIds,
      })
      .orderBy('wallet.id', 'ASC')
      .getMany();

    if (wallets.length !== sortedWalletIds.length) {
      throw new NotFoundException(
        'One or more wallets involved in this transaction could not be found.',
      );
    }

    const walletsById = new Map<string, Wallet>();

    for (const wallet of wallets) {
      walletsById.set(wallet.id, wallet);
    }

    return walletsById;
  }
}
