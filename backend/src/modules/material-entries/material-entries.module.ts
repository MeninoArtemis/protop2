import { Module } from '@nestjs/common';
import { InventoryLedgerModule } from '../inventory-ledger/inventory-ledger.module';
import { MaterialEntriesController } from './material-entries.controller';
import { MaterialEntriesService } from './material-entries.service';

@Module({
  imports: [InventoryLedgerModule],
  controllers: [MaterialEntriesController],
  providers: [MaterialEntriesService],
  exports: [MaterialEntriesService],
})
export class MaterialEntriesModule {}
