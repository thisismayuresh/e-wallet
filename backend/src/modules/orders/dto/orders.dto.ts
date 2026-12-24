import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { AddOrderCommand } from '../commands/add-order.command';

export class OrdersDto implements AddOrderCommand {
  @ApiProperty({ example: 'ORD-2026-0001' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  orderId: string;

  @ApiProperty({ example: 'Alice' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  senderName: string;

  @ApiProperty({ example: 'Bar' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  recieverName: string;

  @ApiProperty({ example: '250.00' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Matches(/^(?:0|[1-9]\d{0,8})(?:\.\d{1,2})?$/, {
    message:
      'Amount must be a positive decimal string with up to 2 decimal places.',
  })
  amount: string;

  @ApiProperty({ example: 'Order notes', required: false })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
