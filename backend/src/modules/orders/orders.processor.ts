import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Order } from '@/entities/order.entity';
import { AddOrderCommand } from './commands/add-order.command';
import { OrderService } from './orders.service';

@Processor('orders')
export class OrdersProcessor extends WorkerHost {
  constructor(private readonly orderService: OrderService) {
    super();
  }

  async process(job: Job<AddOrderCommand>): Promise<Order> {
    if (job.name !== 'addOrder') {
      throw new Error(`Unsupported order job: ${job.name}`);
    }

    return this.orderService.persistOrder(job.data);
  }
}
