import { Module } from '@nestjs/common';
import { InventoryLedgerModule } from '../inventory-ledger/inventory-ledger.module';
import { MaterialsController } from './materials.controller';
import { MaterialsService } from './materials.service';

@Module({
  imports: [InventoryLedgerModule],
  controllers: [MaterialsController],
  providers: [MaterialsService],
  exports: [MaterialsService],
})
export class MaterialsModule {}
