import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrdersDto } from './dto/orders.dto';
import { OrderService } from './orders.service';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orderService: OrderService) {}

  @Post('order')
  addOrder(@Body() order: OrdersDto) {
    return this.orderService.addNewOrder({
      orderId: order.orderId,
      senderName: order.senderName,
      recieverName: order.recieverName,
      amount: order.amount,
      notes: order.notes,
    });
  }
}
