import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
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
import { CreateMaterialConsumptionDto } from './dto/create-material-consumption.dto';
import { UpdateMaterialConsumptionDto } from './dto/update-material-consumption.dto';

const CONSUMPTION_INCLUDE = {
  material: {
    select: { name: true, unit: true },
  },
} satisfies Prisma.MaterialConsumptionInclude;

type ConsumptionWithMaterial = Prisma.MaterialConsumptionGetPayload<{
  include: typeof CONSUMPTION_INCLUDE;
}>;

@Injectable()
export class MaterialConsumptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: InventoryLedgerService,
  ) {}

  private toResponse(consumption: ConsumptionWithMaterial) {
    return {
      id: consumption.id,
      date: formatIsoDate(consumption.date),
      materialId: consumption.materialId,
      materialName: consumption.material.name,
      materialUnit: consumption.material.unit,
      quantity: toNum(consumption.quantity),
      area: consumption.area,
      totalCost: toNum(consumption.totalCost),
      createdById: consumption.createdById,
      createdAt: consumption.createdAt,
      updatedAt: consumption.updatedAt,
    };
  }

  async findAll(query: PeriodQueryDto) {
    const trimmed = query.search?.trim();
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);

    const consumptions = await this.prisma.materialConsumption.findMany({
      where: {
        ...(query.from || query.to ? { date: dateFilter } : {}),
        ...(trimmed
          ? {
              OR: [
                { area: { contains: trimmed, mode: 'insensitive' } },
                { material: { name: { contains: trimmed, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: CONSUMPTION_INCLUDE,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    return consumptions.map((item) => this.toResponse(item));
  }

  async create(dto: CreateMaterialConsumptionDto, userId: string) {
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
      const created = await tx.materialConsumption.create({
        data: {
          date: parseIsoDate(dto.date),
          materialId: dto.materialId,
          quantity: dto.quantity,
          area: dto.area?.trim() || 'Production',
          totalCost,
          createdById: userId,
        },
        include: CONSUMPTION_INCLUDE,
      });

      return this.toResponse(created);
    });
  }

  async update(id: string, dto: UpdateMaterialConsumptionDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.materialConsumption.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'MATERIAL_CONSUMPTION_NOT_FOUND',
          'Material consumption not found.',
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

      const updated = await tx.materialConsumption.update({
        where: { id },
        data: {
          ...(dto.date !== undefined ? { date: parseIsoDate(dto.date) } : {}),
          ...(dto.materialId !== undefined ? { materialId: dto.materialId } : {}),
          ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
          ...(dto.area !== undefined ? { area: dto.area.trim() || 'Production' } : {}),
          totalCost,
        },
        include: CONSUMPTION_INCLUDE,
      });

      return this.toResponse(updated);
    });
  }

  async remove(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.materialConsumption.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'MATERIAL_CONSUMPTION_NOT_FOUND',
          'Material consumption not found.',
        );
      }

      await this.ledger.lockMaterials(tx, [existing.materialId]);
      await tx.materialConsumption.delete({ where: { id } });

      return { deleted: true, id };
    });
  }
}
