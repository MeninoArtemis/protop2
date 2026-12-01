import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { formatIsoDate, parseIsoDate, round2, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryLedgerService } from '../inventory-ledger/inventory-ledger.service';
import { CreateMaterialEntryDto } from './dto/create-material-entry.dto';
import { UpdateMaterialEntryDto } from './dto/update-material-entry.dto';

const ENTRY_INCLUDE = {
  material: {
    select: { name: true, unit: true },
  },
} satisfies Prisma.MaterialEntryInclude;

type EntryWithMaterial = Prisma.MaterialEntryGetPayload<{ include: typeof ENTRY_INCLUDE }>;

@Injectable()
export class MaterialEntriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: InventoryLedgerService,
  ) {}

  private toResponse(entry: EntryWithMaterial) {
    const quantity = toNum(entry.quantity);
    const unitCost = toNum(entry.unitCost);
    const extraCost = toNum(entry.extraCost);

    return {
      id: entry.id,
      date: formatIsoDate(entry.date),
      materialId: entry.materialId,
      materialName: entry.material.name,
      materialUnit: entry.material.unit,
      quantity,
      unitCost,
      extraCost,
      totalAmount: round2(quantity * unitCost + extraCost),
      supplier: entry.supplier,
      isPaid: entry.isPaid,
      dueDate: formatIsoDate(entry.dueDate),
      createdById: entry.createdById,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };
  }

  async findAll(query: PeriodQueryDto) {
    const trimmed = query.search?.trim();
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);

    const entries = await this.prisma.materialEntry.findMany({
      where: {
        ...(query.from || query.to ? { date: dateFilter } : {}),
        ...(trimmed
          ? {
              OR: [
                { supplier: { contains: trimmed, mode: 'insensitive' } },
                { material: { name: { contains: trimmed, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: ENTRY_INCLUDE,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    return entries.map((entry) => this.toResponse(entry));
  }

  async create(dto: CreateMaterialEntryDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.ledger.lockMaterials(tx, [dto.materialId]);

      const isPaid = dto.isPaid ?? true;
      const dueDate = isPaid ? null : dto.dueDate ? parseIsoDate(dto.dueDate) : null;

      const created = await tx.materialEntry.create({
        data: {
          date: parseIsoDate(dto.date),
          materialId: dto.materialId,
          quantity: dto.quantity,
          unitCost: dto.unitCost,
          extraCost: dto.extraCost ?? 0,
          supplier: dto.supplier?.trim() || null,
          isPaid,
          dueDate,
          createdById: userId,
        },
        include: ENTRY_INCLUDE,
      });

      return this.toResponse(created);
    });
  }

  async update(id: string, dto: UpdateMaterialEntryDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.materialEntry.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'MATERIAL_ENTRY_NOT_FOUND',
          'Material entry not found.',
        );
      }

      const nextMaterialId = dto.materialId ?? existing.materialId;
      const affectedIds = [...new Set([existing.materialId, nextMaterialId])];
      await this.ledger.lockMaterials(tx, affectedIds);

      const nextIsPaid = dto.isPaid ?? existing.isPaid;
      let nextDueDate: Date | null | undefined;
      if (nextIsPaid) {
        nextDueDate = null;
      } else if (dto.dueDate !== undefined) {
        nextDueDate = dto.dueDate ? parseIsoDate(dto.dueDate) : null;
      }

      const updated = await tx.materialEntry.update({
        where: { id },
        data: {
          ...(dto.date !== undefined ? { date: parseIsoDate(dto.date) } : {}),
          ...(dto.materialId !== undefined ? { materialId: dto.materialId } : {}),
          ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
          ...(dto.unitCost !== undefined ? { unitCost: dto.unitCost } : {}),
          ...(dto.extraCost !== undefined ? { extraCost: dto.extraCost } : {}),
          ...(dto.supplier !== undefined
            ? { supplier: dto.supplier ? dto.supplier.trim() : null }
            : {}),
          ...(dto.isPaid !== undefined ? { isPaid: nextIsPaid } : {}),
          ...(nextDueDate !== undefined ? { dueDate: nextDueDate } : {}),
        },
        include: ENTRY_INCLUDE,
      });

      for (const matId of affectedIds) {
        const stats = await this.ledger.getMaterialStats(tx, matId);
        if (stats.stock < 0) {
          throw new DomainException(
            HttpStatus.UNPROCESSABLE_ENTITY,
            'NEGATIVE_STOCK_NOT_ALLOWED',
            'Cannot save entry because material stock would become negative.',
          );
        }
      }

      return this.toResponse(updated);
    });
  }

  async togglePaid(id: string) {
    const existing = await this.prisma.materialEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'MATERIAL_ENTRY_NOT_FOUND',
        'Material entry not found.',
      );
    }

    const nextIsPaid = !existing.isPaid;
    const updated = await this.prisma.materialEntry.update({
      where: { id },
      data: {
        isPaid: nextIsPaid,
        dueDate: nextIsPaid ? null : existing.dueDate,
      },
      include: ENTRY_INCLUDE,
    });

    return this.toResponse(updated);
  }

  async remove(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.materialEntry.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'MATERIAL_ENTRY_NOT_FOUND',
          'Material entry not found.',
        );
      }

      await this.ledger.lockMaterials(tx, [existing.materialId]);
      await tx.materialEntry.delete({ where: { id } });

      const stats = await this.ledger.getMaterialStats(tx, existing.materialId);
      if (stats.stock < 0) {
        throw new DomainException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          'NEGATIVE_STOCK_NOT_ALLOWED',
          'Cannot delete entry because material stock would become negative.',
        );
      }

      return { deleted: true, id };
    });
  }
}
