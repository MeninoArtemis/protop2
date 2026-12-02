import { HttpStatus, Injectable } from '@nestjs/common';
import { LossKind, Prisma } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import {
  formatIsoDate,
  parseIsoDate,
  round2,
  round3,
  toNum,
} from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryLedgerService } from '../inventory-ledger/inventory-ledger.service';
import { CreateMaterialLossDto } from './dto/create-material-loss.dto';
import { ListMaterialLossesQueryDto } from './dto/list-material-losses-query.dto';
import { UpdateMaterialLossDto } from './dto/update-material-loss.dto';

const LOSS_INCLUDE = {
  material: {
    select: { name: true, unit: true },
  },
} satisfies Prisma.MaterialLossInclude;

type LossWithMaterial = Prisma.MaterialLossGetPayload<{ include: typeof LOSS_INCLUDE }>;

@Injectable()
export class MaterialLossesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: InventoryLedgerService,
  ) {}

  private toResponse(loss: LossWithMaterial) {
    return {
      id: loss.id,
      date: formatIsoDate(loss.date),
      materialId: loss.materialId,
      materialName: loss.material.name,
      materialUnit: loss.material.unit,
      quantity: toNum(loss.quantity),
      area: loss.area,
      kind: loss.kind,
      reason: loss.reason,
      totalCost: toNum(loss.totalCost),
      createdById: loss.createdById,
      createdAt: loss.createdAt,
      updatedAt: loss.updatedAt,
    };
  }

  async findAll(query: ListMaterialLossesQueryDto) {
    const trimmed = query.search?.trim();
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);

    const losses = await this.prisma.materialLoss.findMany({
      where: {
        ...(query.from || query.to ? { date: dateFilter } : {}),
        ...(query.kind ? { kind: query.kind } : {}),
        ...(trimmed
          ? {
              OR: [
                { area: { contains: trimmed, mode: 'insensitive' } },
                { reason: { contains: trimmed, mode: 'insensitive' } },
                { material: { name: { contains: trimmed, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: LOSS_INCLUDE,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    let recyclableCost = 0;
    let definitiveCost = 0;
    const items = losses.map((loss) => {
      const item = this.toResponse(loss);
      if (loss.kind === LossKind.RECYCLABLE) {
        recyclableCost += item.totalCost;
      } else {
        definitiveCost += item.totalCost;
      }
      return item;
    });

    return {
      items,
      summary: {
        recyclableCost: round2(recyclableCost),
        definitiveCost: round2(definitiveCost),
        totalCost: round2(recyclableCost + definitiveCost),
      },
    };
  }

  async create(dto: CreateMaterialLossDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.ledger.lockMaterials(tx, [dto.materialId]);

      const stats = await this.ledger.getMaterialStats(tx, dto.materialId);
      if (dto.quantity > stats.stock) {
        throw new DomainException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          'INSUFFICIENT_MATERIAL_STOCK',
          `Insufficient material stock (available: ${stats.stock}).`,
        );
      }

      const totalCost = round2(dto.quantity * stats.averageCost);
      const created = await tx.materialLoss.create({
        data: {
          date: parseIsoDate(dto.date),
          materialId: dto.materialId,
          quantity: dto.quantity,
          area: dto.area?.trim() || 'Production',
          kind: dto.kind ?? LossKind.RECYCLABLE,
          reason: dto.reason.trim(),
          totalCost,
          createdById: userId,
        },
        include: LOSS_INCLUDE,
      });

      return this.toResponse(created);
    });
  }

  async update(id: string, dto: UpdateMaterialLossDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.materialLoss.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'MATERIAL_LOSS_NOT_FOUND',
          'Material loss not found.',
        );
      }

      const nextMaterialId = dto.materialId ?? existing.materialId;
      await this.ledger.lockMaterials(tx, [existing.materialId, nextMaterialId]);

      const stats = await this.ledger.getMaterialStats(tx, nextMaterialId);
      const existingQty = toNum(existing.quantity);
      const nextQty = dto.quantity ?? existingQty;
      const available = round3(
        stats.stock + (existing.materialId === nextMaterialId ? existingQty : 0),
      );

      if (nextQty > available) {
        throw new DomainException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          'INSUFFICIENT_MATERIAL_STOCK',
          `Insufficient material stock (available: ${available}).`,
        );
      }

      const unchangedMaterialAndQty =
        nextMaterialId === existing.materialId && nextQty === existingQty;
      const totalCost = unchangedMaterialAndQty
        ? toNum(existing.totalCost)
        : round2(nextQty * stats.averageCost);

      const updated = await tx.materialLoss.update({
        where: { id },
        data: {
          ...(dto.date !== undefined ? { date: parseIsoDate(dto.date) } : {}),
          ...(dto.materialId !== undefined ? { materialId: dto.materialId } : {}),
          ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
          ...(dto.area !== undefined ? { area: dto.area.trim() || 'Production' } : {}),
          ...(dto.kind !== undefined ? { kind: dto.kind } : {}),
          ...(dto.reason !== undefined ? { reason: dto.reason.trim() } : {}),
          totalCost,
        },
        include: LOSS_INCLUDE,
      });

      return this.toResponse(updated);
    });
  }

  async remove(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.materialLoss.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'MATERIAL_LOSS_NOT_FOUND',
          'Material loss not found.',
        );
      }

      await this.ledger.lockMaterials(tx, [existing.materialId]);
      await tx.materialLoss.delete({ where: { id } });

      return { deleted: true, id };
    });
  }
}
