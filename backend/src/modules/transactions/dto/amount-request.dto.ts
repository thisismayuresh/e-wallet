import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class AmountRequestDto {
  @ApiProperty({
    example: '250.00',
    description:
      'Decimal amount as a string (up to 2 decimal places). Strings avoid floating point precision loss.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Matches(/^(?:0|[1-9]\d{0,8})(?:\.\d{1,2})?$/, {
    message:
      'Amount must be a positive decimal string with up to 2 decimal places.',
  })
  amount: string;

  @ApiProperty({
    example: 'USD',
    description: 'Currency of the submitted amount.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(/^[A-Z]{3}$/, {
    message: 'Currency must be a 3-letter ISO code.',
  })
  currency: string;

  @ApiProperty({
    example: 'Coffee with the design team',
    required: false,
    maxLength: 255,
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(255)
  description?: string;
}
