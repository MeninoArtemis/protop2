import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { round2, round3, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';

export interface MaterialStats {
  boughtQuantity: number;
  boughtCost: number;
  usedQuantity: number;
  lostQuantity: number;
  stock: number;
  averageCost: number;
  stockValue: number;
}

export const EMPTY_MATERIAL_STATS: MaterialStats = {
  boughtQuantity: 0,
  boughtCost: 0,
  usedQuantity: 0,
  lostQuantity: 0,
  stock: 0,
  averageCost: 0,
  stockValue: 0,
};

export function computeStatsFromAggregates(raw: {
  boughtQuantity: number;
  boughtCost: number;
  usedQuantity: number;
  lostQuantity: number;
}): MaterialStats {
  const stock = round3(raw.boughtQuantity - raw.usedQuantity - raw.lostQuantity);
  const averageCost = raw.boughtQuantity > 0 ? raw.boughtCost / raw.boughtQuantity : 0;
  return {
    boughtQuantity: round3(raw.boughtQuantity),
    boughtCost: round2(raw.boughtCost),
    usedQuantity: round3(raw.usedQuantity),
    lostQuantity: round3(raw.lostQuantity),
    stock,
    averageCost: Math.round((averageCost + Number.EPSILON) * 10000) / 10000,
    stockValue: round2(stock * averageCost),
  };
}

@Injectable()
export class InventoryLedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async lockMaterials(tx: Prisma.TransactionClient, materialIds: string[]): Promise<void> {
    const uniqueSorted = [...new Set(materialIds)].sort();
    for (const id of uniqueSorted) {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM materials WHERE id = ${id}::uuid FOR UPDATE
      `;
      if (!rows.length) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'MATERIAL_NOT_FOUND',
          `Material ${id} not found.`,
        );
      }
    }
  }

  async getMaterialStats(
    client: Prisma.TransactionClient | PrismaService,
    materialId: string,
  ): Promise<MaterialStats> {
    const [entries, consumptions, losses] = await Promise.all([
      client.materialEntry.findMany({
        where: { materialId },
        select: { quantity: true, unitCost: true, extraCost: true },
      }),
      client.materialConsumption.aggregate({
        where: { materialId },
        _sum: { quantity: true },
      }),
      client.materialLoss.aggregate({
        where: { materialId },
        _sum: { quantity: true },
      }),
    ]);

    let boughtQuantity = 0;
    let boughtCost = 0;
    for (const e of entries) {
      const qty = toNum(e.quantity);
      boughtQuantity += qty;
      boughtCost += qty * toNum(e.unitCost) + toNum(e.extraCost);
    }

    return computeStatsFromAggregates({
      boughtQuantity,
      boughtCost,
      usedQuantity: toNum(consumptions._sum.quantity),
      lostQuantity: toNum(losses._sum.quantity),
    });
  }

  async getAllMaterialsStatsMap(
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<Map<string, MaterialStats>> {
    const [entries, consumptions, losses] = await Promise.all([
      client.materialEntry.findMany({
        select: { materialId: true, quantity: true, unitCost: true, extraCost: true },
      }),
      client.materialConsumption.groupBy({
        by: ['materialId'],
        _sum: { quantity: true },
      }),
      client.materialLoss.groupBy({
        by: ['materialId'],
        _sum: { quantity: true },
      }),
    ]);

    const acc = new Map<
      string,
      { boughtQuantity: number; boughtCost: number; usedQuantity: number; lostQuantity: number }
    >();
    const ensure = (id: string) => {
      if (!acc.has(id)) {
        acc.set(id, { boughtQuantity: 0, boughtCost: 0, usedQuantity: 0, lostQuantity: 0 });
      }
      return acc.get(id)!;
    };

    for (const e of entries) {
      const item = ensure(e.materialId);
      const qty = toNum(e.quantity);
      item.boughtQuantity += qty;
      item.boughtCost += qty * toNum(e.unitCost) + toNum(e.extraCost);
    }
    for (const c of consumptions) ensure(c.materialId).usedQuantity += toNum(c._sum.quantity);
    for (const l of losses) ensure(l.materialId).lostQuantity += toNum(l._sum.quantity);

    const out = new Map<string, MaterialStats>();
    for (const [id, raw] of acc.entries()) {
      out.set(id, computeStatsFromAggregates(raw));
    }
    return out;
  }
}
