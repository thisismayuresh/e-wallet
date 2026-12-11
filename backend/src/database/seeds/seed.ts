import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AppModule } from '@/app.module';
import { AuthService } from '@/modules/auth/auth.service';
import { UsersService } from '@/modules/users/users.service';
import { TransactionsService } from '@/modules/transactions/transactions.service';
import { Transaction } from '@/entities/transaction.entity';

const DEMO_PASSWORD = 'Password123!';

interface SeedUser {
  email: string;
  firstName: string;
  lastName: string;
  defaultCurrency: string;
}

const seedUsers: SeedUser[] = [
  {
    email: 'demo@e-wallet.dev',
    firstName: 'Jordan',
    lastName: 'Reed',
    defaultCurrency: 'USD',
  },
  {
    email: 'alice@e-wallet.dev',
    firstName: 'Alice',
    lastName: 'Morgan',
    defaultCurrency: 'EUR',
  },
  {
    email: 'maya@e-wallet.dev',
    firstName: 'Maya',
    lastName: 'Chen',
    defaultCurrency: 'GBP',
  },
];

async function ensureSeedUser(
  authService: AuthService,
  usersService: UsersService,
  seedUser: SeedUser,
): Promise<void> {
  const existingUser = await usersService.findByEmailForAuthentication(
    seedUser.email,
  );

  if (existingUser) {
    await authService.login({
      email: seedUser.email,
      password: DEMO_PASSWORD,
    });
    return;
  }

  await authService.register({
    ...seedUser,
    password: DEMO_PASSWORD,
  });
}

async function runSeed(): Promise<void> {
  const application = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const authService = application.get(AuthService);
    const usersService = application.get(UsersService);
    const transactionsService = application.get(TransactionsService);

    for (const seedUser of seedUsers) {
      await ensureSeedUser(authService, usersService, seedUser);
    }

    await transactionsService.fundWallet(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      {
        amount: '5000.00',
        currency: 'USD',
        description: 'Opening wallet funding',
      },
      'seed-demo-funding-1',
    );

    await transactionsService.fundWallet(
      await getUserId(usersService, 'alice@e-wallet.dev'),
      {
        amount: '3000.00',
        currency: 'EUR',
        description: 'Freelance project payment',
      },
      'seed-alice-funding-1',
    );

    await transactionsService.fundWallet(
      await getUserId(usersService, 'maya@e-wallet.dev'),
      {
        amount: '2000.00',
        currency: 'GBP',
        description: 'Opening wallet funding',
      },
      'seed-maya-funding-1',
    );

    await transactionsService.transferFunds(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      'demo@e-wallet.dev',
      {
        amount: '1200.00',
        currency: 'USD',
        recipientEmail: 'alice@e-wallet.dev',
        description: 'Design retainer',
      },
      'seed-demo-transfer-1',
    );

    await transactionsService.withdrawFunds(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      {
        amount: '250.00',
        currency: 'USD',
        description: 'ATM withdrawal',
      },
      'seed-demo-withdrawal-1',
    );

    await transactionsService.fundWallet(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      {
        amount: '2000.00',
        currency: 'USD',
        description: 'Client payout',
      },
      'seed-demo-funding-2',
    );

    await transactionsService.fundWallet(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      {
        amount: '8000.00',
        currency: 'USD',
        description: 'Quarterly bonus',
      },
      'seed-demo-funding-3',
    );

    await transactionsService.transferFunds(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      'demo@e-wallet.dev',
      {
        amount: '2600.00',
        currency: 'USD',
        recipientEmail: 'alice@e-wallet.dev',
        description: 'Vendor settlement',
      },
      'seed-demo-transfer-2',
    );

    await transactionsService.transferFunds(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      'demo@e-wallet.dev',
      {
        amount: '2600.00',
        currency: 'USD',
        recipientEmail: 'alice@e-wallet.dev',
        description: 'Vendor settlement',
      },
      'seed-demo-transfer-3',
    );

    await transactionsService.transferFunds(
      await getUserId(usersService, 'demo@e-wallet.dev'),
      'demo@e-wallet.dev',
      {
        amount: '2600.00',
        currency: 'USD',
        recipientEmail: 'alice@e-wallet.dev',
        description: 'Vendor settlement',
      },
      'seed-demo-transfer-4',
    );

    await transactionsService.transferFunds(
      await getUserId(usersService, 'maya@e-wallet.dev'),
      'maya@e-wallet.dev',
      {
        amount: '350.00',
        currency: 'GBP',
        recipientEmail: 'demo@e-wallet.dev',
        description: 'Shared trip reimbursement',
      },
      'seed-maya-transfer-1',
    );

    await transactionsService.withdrawFunds(
      await getUserId(usersService, 'alice@e-wallet.dev'),
      {
        amount: '200.00',
        currency: 'EUR',
        description: 'Studio supplies',
      },
      'seed-alice-withdrawal-1',
    );

    const transactionRepository = application.get<Repository<Transaction>>(
      getRepositoryToken(Transaction),
    );

    await backdateTransaction(
      transactionRepository,
      'seed-demo-funding-1',
      5,
    );
    await backdateTransaction(
      transactionRepository,
      'seed-demo-funding-2',
      2,
    );
    await backdateTransaction(
      transactionRepository,
      'seed-alice-funding-1',
      4,
    );
    await backdateTransaction(
      transactionRepository,
      'seed-maya-funding-1',
      3,
    );

    console.log('');
    console.log('Seed complete. Demo accounts:');
    console.log(`  demo@e-wallet.dev  / ${DEMO_PASSWORD}  (USD wallet)`);
    console.log(`  alice@e-wallet.dev / ${DEMO_PASSWORD}  (EUR wallet)`);
    console.log(`  maya@e-wallet.dev  / ${DEMO_PASSWORD}  (GBP wallet)`);
    console.log('');
  } finally {
    await application.close();
  }
}

async function backdateTransaction(
  transactionRepository: Repository<Transaction>,
  idempotencyKey: string,
  daysAgo: number,
): Promise<void> {
  const createdAt = new Date();
  createdAt.setUTCDate(createdAt.getUTCDate() - daysAgo);
  createdAt.setUTCHours(10, 15, 0, 0);

  await transactionRepository.update(
    { idempotencyKey },
    { createdAt },
  );
}

async function getUserId(
  usersService: UsersService,
  email: string,
): Promise<string> {
  const user = await usersService.findByEmailForAuthentication(email);

  if (!user) {
    throw new Error(`Seed user ${email} was not created.`);
  }

  return user.id;
}

runSeed().catch((error: unknown) => {
  console.error('Seeding failed:', error);
  process.exitCode = 1;
});
