import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@/common/decorators/public.decorator';
import { ExchangeRatesService } from '@/modules/exchange-rates/exchange-rates.service';

@ApiTags('Exchange rates')
@Controller('exchange-rates')
export class ExchangeRatesController {
  constructor(private readonly exchangeRatesService: ExchangeRatesService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List supported currencies and USD reference rates',
  })
  @ApiOkResponse({
    description:
      'Rates are expressed as units of each currency per one US dollar.',
  })
  listRates() {
    return this.exchangeRatesService.listRates();
  }
}
