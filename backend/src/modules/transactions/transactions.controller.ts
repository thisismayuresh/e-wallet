import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { IdempotencyKey } from '@/common/decorators/idempotency-key.decorator';
import type { AuthUser } from '@/common/interfaces/auth-user.interface';
import { AnalyticsQueryDto } from '@/modules/transactions/dto/analytics-query.dto';
import { FundWalletDto } from '@/modules/transactions/dto/fund-wallet.dto';
import { TransactionQueryDto } from '@/modules/transactions/dto/transaction-query.dto';
import { TransferFundsDto } from '@/modules/transactions/dto/transfer-funds.dto';
import { WithdrawFundsDto } from '@/modules/transactions/dto/withdraw-funds.dto';
import { TransactionsService } from '@/modules/transactions/transactions.service';

@ApiTags('Transactions')
@ApiBearerAuth('access-token')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly transactionsService: TransactionsService,
  ) {}

  @Post('fund')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description:
      'Optional unique key that safely replays the same funding request.',
  })
  @ApiOperation({ summary: 'Add funds to the authenticated wallet' })
  fundWallet(
    @CurrentUser() currentUser: AuthUser,
    @Body() fundDto: FundWalletDto,
    @IdempotencyKey() idempotencyKey: string | null,
  ) {
    return this.transactionsService.fundWallet(
      currentUser.id,
      fundDto,
      idempotencyKey,
    );
  }

  @Post('transfer')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description:
      'Optional unique key that safely replays the same transfer request.',
  })
  @ApiOperation({
    summary: 'Transfer funds to another wallet with automatic FX conversion',
  })
  transferFunds(
    @CurrentUser() currentUser: AuthUser,
    @Body() transferDto: TransferFundsDto,
    @IdempotencyKey() idempotencyKey: string | null,
  ) {
    return this.transactionsService.transferFunds(
      currentUser.id,
      currentUser.email,
      transferDto,
      idempotencyKey,
    );
  }

  @Post('withdraw')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description:
      'Optional unique key that safely replays the same withdrawal request.',
  })
  @ApiOperation({ summary: 'Withdraw funds from the authenticated wallet' })
  withdrawFunds(
    @CurrentUser() currentUser: AuthUser,
    @Body() withdrawDto: WithdrawFundsDto,
    @IdempotencyKey() idempotencyKey: string | null,
  ) {
    return this.transactionsService.withdrawFunds(
      currentUser.id,
      withdrawDto,
      idempotencyKey,
    );
  }

  @Get('limits')
  @ApiOperation({
    summary: 'Get daily outgoing limit usage and fraud policy thresholds',
  })
  getDailyLimits(@CurrentUser() currentUser: AuthUser) {
    return this.transactionsService.getDailyLimitStatus(currentUser.id);
  }

  @Get('analytics')
  @ApiOperation({
    summary: 'Get credited/debited totals and a daily activity series',
  })
  getAnalytics(
    @CurrentUser() currentUser: AuthUser,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.transactionsService.getAnalytics(currentUser.id, query);
  }

  @Get()
  @ApiOperation({
    summary: 'List the authenticated user transaction history',
  })
  getTransactionHistory(
    @CurrentUser() currentUser: AuthUser,
    @Query() query: TransactionQueryDto,
  ) {
    return this.transactionsService.getTransactionHistory(
      currentUser.id,
      query,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one transaction from the authenticated ledger' })
  getTransactionById(
    @CurrentUser() currentUser: AuthUser,
    @Param('id', new ParseUUIDPipe()) transactionId: string,
  ) {
    return this.transactionsService.getTransactionById(
      currentUser.id,
      transactionId,
    );
  }
}
