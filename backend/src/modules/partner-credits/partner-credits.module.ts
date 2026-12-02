import { Module } from '@nestjs/common';
import { PartnerCreditsController } from './partner-credits.controller';
import { PartnerCreditsService } from './partner-credits.service';

@Module({
  controllers: [PartnerCreditsController],
  providers: [PartnerCreditsService],
  exports: [PartnerCreditsService],
})
export class PartnerCreditsModule {}
