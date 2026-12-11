import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from './user.entity';
import { Wallet } from './wallet.entity';

export enum TransactionType {
  FUNDING = 'FUNDING',
  WITHDRAWAL = 'WITHDRAWAL',
  TRANSFER_IN = 'TRANSFER_IN',
  TRANSFER_OUT = 'TRANSFER_OUT',
}

export enum TransactionDirection {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT',
}

export enum TransactionStatus {
  COMPLETED = 'COMPLETED',
  FLAGGED = 'FLAGGED',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ type: 'uuid' })
  walletId: string;

  @ManyToOne(() => Wallet, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wallet_id' })
  wallet: Relation<Wallet>;

  @Column({ type: 'uuid', nullable: true })
  counterpartyWalletId: string | null;

  @ManyToOne(() => Wallet, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'counterparty_wallet_id' })
  counterpartyWallet: Relation<Wallet> | null;

  @Column({ type: 'varchar', length: 20 })
  type: TransactionType;

  @Column({ type: 'varchar', length: 10 })
  direction: TransactionDirection;

  @Column({ type: 'varchar', length: 20 })
  status: TransactionStatus;

  @Column({ type: 'numeric', precision: 18, scale: 2 })
  amount: string;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ type: 'numeric', precision: 18, scale: 2, nullable: true })
  sourceAmount: string | null;

  @Column({ type: 'varchar', length: 3, nullable: true })
  sourceCurrency: string | null;

  @Column({ type: 'numeric', precision: 18, scale: 8 })
  exchangeRate: string;

  @Column({ type: 'numeric', precision: 18, scale: 2 })
  amountInUsd: string;

  @Column({ type: 'numeric', precision: 18, scale: 2 })
  balanceBefore: string;

  @Column({ type: 'numeric', precision: 18, scale: 2 })
  balanceAfter: string;

  @Column({ type: 'varchar', length: 40 })
  reference: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  idempotencyKey: string | null;

  @Column({ type: 'varchar', length: 255 })
  description: string;

  @Column({ type: 'integer', default: 0 })
  fraudScore: number;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  fraudReasons: string[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
