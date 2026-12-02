import { Module } from '@nestjs/common';
import { InventoryLedgerModule } from '../inventory-ledger/inventory-ledger.module';
import { MaterialLossesController } from './material-losses.controller';
import { MaterialLossesService } from './material-losses.service';

@Module({
  imports: [InventoryLedgerModule],
  controllers: [MaterialLossesController],
  providers: [MaterialLossesService],
  exports: [MaterialLossesService],
})
export class MaterialLossesModule {}
