import { Module } from '@nestjs/common';
import { InventoryLedgerModule } from '../inventory-ledger/inventory-ledger.module';
import { MaterialConsumptionsController } from './material-consumptions.controller';
import { MaterialConsumptionsService } from './material-consumptions.service';

@Module({
  imports: [InventoryLedgerModule],
  controllers: [MaterialConsumptionsController],
  providers: [MaterialConsumptionsService],
  exports: [MaterialConsumptionsService],
})
export class MaterialConsumptionsModule {}
