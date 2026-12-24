import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { Repository } from 'typeorm';
import { Order } from '@/entities/order.entity';
import { AddOrderCommand } from './commands/add-order.command';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectQueue('orders')
    private readonly orderQueue: Queue<AddOrderCommand>,
  ) { }

  async addNewOrder(order: AddOrderCommand): Promise<{ jobId?: string }> {
    const job = await this.orderQueue.add('addOrder', order, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });

    return { jobId: job.id };
  }

  async persistOrder(order: AddOrderCommand): Promise<Order> {
    const existingOrder = await this.orderRepository.findOneBy({
      orderId: order.orderId,
    });

    if (existingOrder) {
      return existingOrder;
    }

    const newOrder = this.orderRepository.create(order);

    return this.orderRepository.save(newOrder);
  }
}
