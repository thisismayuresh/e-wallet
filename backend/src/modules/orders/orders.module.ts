import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { Order } from '@/entities/order.entity';
import { OrdersController } from './orders.controller';
import { OrdersProcessor } from './orders.processor';
import { OrderService } from './orders.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order]), BullModule.registerQueue({ name: 'orders' })],
  controllers: [OrdersController],
  providers: [OrderService, OrdersProcessor],
})
export class OrdersModule {}
