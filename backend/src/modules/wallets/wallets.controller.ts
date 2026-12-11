import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { AuthUser } from '@/common/interfaces/auth-user.interface';
import { RecipientLookupQueryDto } from '@/modules/wallets/dto/recipient-lookup-query.dto';
import { WalletsService } from '@/modules/wallets/wallets.service';

@ApiTags('Wallet')
@ApiBearerAuth('access-token')
@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the authenticated user wallet and balance' })
  getMyWallet(@CurrentUser() currentUser: AuthUser) {
    return this.walletsService.getWalletViewByUserId(currentUser.id);
  }

  @Get('lookup')
  @ApiOperation({
    summary: 'Look up a recipient wallet by email before transferring',
  })
  lookupRecipient(@Query() query: RecipientLookupQueryDto) {
    return this.walletsService.findRecipientByEmail(query.email);
  }
}
