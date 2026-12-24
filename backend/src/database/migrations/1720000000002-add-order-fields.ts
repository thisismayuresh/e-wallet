import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrderFields1720000000002 implements MigrationInterface {
  name = 'AddOrderFields1720000000002';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN "order_id" varchar(64)`,
    );
    await queryRunner.query(
      `UPDATE "orders" SET "order_id" = "id"::text WHERE "order_id" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "order_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "UQ_orders_order_id" UNIQUE ("order_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN "amount" numeric(18,2) NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(`ALTER TABLE "orders" ADD COLUMN "notes" text`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "notes"`);
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "UQ_orders_order_id"`,
    );
    await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "order_id"`);
    await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "amount"`);
  }
}
