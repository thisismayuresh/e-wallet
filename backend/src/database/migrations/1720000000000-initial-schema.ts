import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1720000000000 implements MigrationInterface {
  name = 'InitialSchema1720000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" varchar(255) NOT NULL,
        "password_hash" varchar(255) NOT NULL,
        "first_name" varchar(80) NOT NULL,
        "last_name" varchar(80),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "wallets" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "currency" varchar(3) NOT NULL,
        "balance" numeric(18,2) NOT NULL DEFAULT 0,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_wallets_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_wallets_user_id" UNIQUE ("user_id"),
        CONSTRAINT "CHK_wallets_balance_non_negative" CHECK ("balance" >= 0),
        CONSTRAINT "FK_wallets_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "exchange_rates" (
        "currency_code" varchar(3) NOT NULL,
        "name" varchar(80) NOT NULL,
        "symbol" varchar(8) NOT NULL,
        "units_per_usd" numeric(18,8) NOT NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_exchange_rates_currency_code" PRIMARY KEY ("currency_code"),
        CONSTRAINT "CHK_exchange_rates_positive" CHECK ("units_per_usd" > 0)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "wallet_id" uuid NOT NULL,
        "counterparty_wallet_id" uuid,
        "type" varchar(20) NOT NULL,
        "direction" varchar(10) NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'COMPLETED',
        "amount" numeric(18,2) NOT NULL,
        "currency" varchar(3) NOT NULL,
        "source_amount" numeric(18,2),
        "source_currency" varchar(3),
        "exchange_rate" numeric(18,8) NOT NULL,
        "amount_in_usd" numeric(18,2) NOT NULL,
        "balance_before" numeric(18,2) NOT NULL,
        "balance_after" numeric(18,2) NOT NULL,
        "reference" varchar(40) NOT NULL,
        "idempotency_key" varchar(100),
        "description" varchar(255) NOT NULL,
        "fraud_score" integer NOT NULL DEFAULT 0,
        "fraud_reasons" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_transactions_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_transactions_amount_positive" CHECK ("amount" > 0),
        CONSTRAINT "CHK_transactions_direction" CHECK ("direction" IN ('CREDIT', 'DEBIT')),
        CONSTRAINT "CHK_transactions_type" CHECK ("type" IN ('FUNDING', 'WITHDRAWAL', 'TRANSFER_IN', 'TRANSFER_OUT')),
        CONSTRAINT "CHK_transactions_status" CHECK ("status" IN ('COMPLETED', 'FLAGGED')),
        CONSTRAINT "FK_transactions_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_transactions_wallet" FOREIGN KEY ("wallet_id")
          REFERENCES "wallets"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_transactions_counterparty_wallet" FOREIGN KEY ("counterparty_wallet_id")
          REFERENCES "wallets"("id") ON DELETE SET NULL
      )
    `);


    await queryRunner.query(`
      CREATE INDEX "IDX_transactions_user_created_at"
        ON "transactions" ("user_id", "created_at" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_transactions_reference"
        ON "transactions" ("reference")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_transactions_user_daily_usage"
        ON "transactions" ("user_id", "direction", "created_at")
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_transactions_user_idempotency_key"
        ON "transactions" ("user_id", "idempotency_key")
        WHERE "idempotency_key" IS NOT NULL
    `);

    await queryRunner.query(`
      INSERT INTO "exchange_rates" ("currency_code", "name", "symbol", "units_per_usd")
      VALUES
        ('USD', 'US Dollar', '$', 1.00000000),
        ('EUR', 'Euro', '€', 0.92000000),
        ('GBP', 'British Pound', '£', 0.79000000),
        ('INR', 'Indian Rupee', '₹', 83.20000000),
        ('AED', 'UAE Dirham', 'د.إ', 3.67250000)
      ON CONFLICT ("currency_code") DO NOTHING
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TABLE "exchange_rates"`);
    await queryRunner.query(`DROP TABLE "wallets"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
