import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';
import { AmountRequestDto } from '@/modules/transactions/dto/amount-request.dto';

export class TransferFundsDto extends AmountRequestDto {
  @ApiProperty({
    example: 'alice@e-wallet.dev',
    description: 'Email address of the e-wallet wallet owner.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Enter a valid recipient email address.' })
  @MaxLength(255)
  recipientEmail: string;
}
