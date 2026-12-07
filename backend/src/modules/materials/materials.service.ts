import { HttpStatus, Injectable } from '@nestjs/common';
import { Material, Prisma } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import {
  EMPTY_MATERIAL_STATS,
  InventoryLedgerService,
  MaterialStats,
} from '../inventory-ledger/inventory-ledger.service';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';

@Injectable()
export class MaterialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: InventoryLedgerService,
  ) {}

  private toResponse(
    material: Material,
    stats: MaterialStats = EMPTY_MATERIAL_STATS,
    hasMovements?: boolean,
  ) {
    const minStock = toNum(material.minStock);
    const derivedHasMovements =
      hasMovements ??
      (stats.boughtQuantity > 0 || stats.usedQuantity > 0 || stats.lostQuantity > 0);
    return {
      id: material.id,
      name: material.name,
      category: material.category,
      unit: material.unit,
      minStock,
      supplier: material.supplier,
      createdAt: material.createdAt,
      updatedAt: material.updatedAt,
      boughtQuantity: stats.boughtQuantity,
      boughtCost: stats.boughtCost,
      usedQuantity: stats.usedQuantity,
      lostQuantity: stats.lostQuantity,
      stock: stats.stock,
      averageCost: stats.averageCost,
      stockValue: stats.stockValue,
      isLowStock: minStock > 0 && stats.stock <= minStock,
      hasMovements: derivedHasMovements,
    };
  }

  private async hasMaterialMovements(
    client: Prisma.TransactionClient | PrismaService,
    materialId: string,
  ): Promise<boolean> {
    const [entryCount, consumptionCount, lossCount] = await Promise.all([
      client.materialEntry.count({ where: { materialId } }),
      client.materialConsumption.count({ where: { materialId } }),
      client.materialLoss.count({ where: { materialId } }),
    ]);

    return entryCount > 0 || consumptionCount > 0 || lossCount > 0;
  }

  async findAll(search?: string) {
    const trimmed = search?.trim();
    const [materials, statsMap] = await Promise.all([
      this.prisma.material.findMany({
        where: trimmed
          ? {
              OR: [
                { name: { contains: trimmed, mode: 'insensitive' } },
                { category: { contains: trimmed, mode: 'insensitive' } },
                { supplier: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : undefined,
        orderBy: { name: 'asc' },
      }),
      this.ledger.getAllMaterialsStatsMap(),
    ]);

    return materials.map((material) => {
      const stats = statsMap.get(material.id);
      return this.toResponse(material, stats ?? EMPTY_MATERIAL_STATS, stats !== undefined);
    });
  }

  async create(dto: CreateMaterialDto) {
    const created = await this.prisma.material.create({
      data: {
        name: dto.name.trim(),
        category: dto.category?.trim() || null,
        unit: dto.unit?.trim() || 'kg',
        minStock: dto.minStock ?? 0,
        supplier: dto.supplier?.trim() || null,
      },
    });

    return this.toResponse(created, EMPTY_MATERIAL_STATS, false);
  }

  async update(id: string, dto: UpdateMaterialDto) {
    return this.prisma.$transaction(async (tx) => {
      await this.ledger.lockMaterials(tx, [id]);

      const existing = await tx.material.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(HttpStatus.NOT_FOUND, 'MATERIAL_NOT_FOUND', 'Material not found.');
      }

      const nextUnit = dto.unit !== undefined ? dto.unit.trim() : undefined;
      let checkedHasMovements: boolean | undefined;

      if (nextUnit !== undefined && nextUnit !== existing.unit) {
        checkedHasMovements = await this.hasMaterialMovements(tx, id);
        if (checkedHasMovements) {
          throw new DomainException(
            HttpStatus.CONFLICT,
            'MATERIAL_UNIT_LOCKED',
            'Cannot change material unit because it already has inventory movements.',
          );
        }
      }

      const updated = await tx.material.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.category !== undefined ? { category: dto.category ? dto.category.trim() : null } : {}),
          ...(nextUnit !== undefined ? { unit: nextUnit } : {}),
          ...(dto.minStock !== undefined ? { minStock: dto.minStock } : {}),
          ...(dto.supplier !== undefined ? { supplier: dto.supplier ? dto.supplier.trim() : null } : {}),
        },
      });

      const stats = await this.ledger.getMaterialStats(tx, id);
      return this.toResponse(updated, stats, checkedHasMovements);
    });
  }

  async remove(id: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.ledger.lockMaterials(tx, [id]);

      const existing = await tx.material.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(HttpStatus.NOT_FOUND, 'MATERIAL_NOT_FOUND', 'Material not found.');
      }

      if (await this.hasMaterialMovements(tx, id)) {
        throw new DomainException(
          HttpStatus.CONFLICT,
          'MATERIAL_HAS_MOVEMENTS',
          'Cannot delete material because it already has inventory movements.',
        );
      }

      await tx.material.delete({ where: { id } });
      return { deleted: true, id };
    });
  }
}
