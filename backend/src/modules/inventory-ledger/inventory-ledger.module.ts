import { Module } from '@nestjs/common';
import { InventoryLedgerService } from './inventory-ledger.service';

@Module({
  providers: [InventoryLedgerService],
  exports: [InventoryLedgerService],
})
export class InventoryLedgerModule {}
