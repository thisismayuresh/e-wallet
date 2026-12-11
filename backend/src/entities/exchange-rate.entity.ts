import {
  Column,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('exchange_rates')
export class ExchangeRate {
  @PrimaryColumn({ type: 'varchar', length: 3 })
  currencyCode: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'varchar', length: 8 })
  symbol: string;

  @Column({ type: 'numeric', precision: 18, scale: 8 })
  unitsPerUsd: string;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
