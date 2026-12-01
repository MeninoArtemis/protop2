import { HttpStatus, Injectable } from '@nestjs/common';
import { Material } from '@prisma/client';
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

  private toResponse(material: Material, stats: MaterialStats = EMPTY_MATERIAL_STATS) {
    const minStock = toNum(material.minStock);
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
    };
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

    return materials.map((material) =>
      this.toResponse(material, statsMap.get(material.id) ?? EMPTY_MATERIAL_STATS),
    );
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

    return this.toResponse(created, EMPTY_MATERIAL_STATS);
  }

  async update(id: string, dto: UpdateMaterialDto) {
    const existing = await this.prisma.material.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'MATERIAL_NOT_FOUND', 'Material not found.');
    }

    const updated = await this.prisma.material.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.category !== undefined ? { category: dto.category ? dto.category.trim() : null } : {}),
        ...(dto.unit !== undefined ? { unit: dto.unit.trim() } : {}),
        ...(dto.minStock !== undefined ? { minStock: dto.minStock } : {}),
        ...(dto.supplier !== undefined ? { supplier: dto.supplier ? dto.supplier.trim() : null } : {}),
      },
    });

    const stats = await this.ledger.getMaterialStats(this.prisma, id);
    return this.toResponse(updated, stats);
  }

  async remove(id: string) {
    const existing = await this.prisma.material.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'MATERIAL_NOT_FOUND', 'Material not found.');
    }

    const [entryCount, consumptionCount, lossCount] = await Promise.all([
      this.prisma.materialEntry.count({ where: { materialId: id } }),
      this.prisma.materialConsumption.count({ where: { materialId: id } }),
      this.prisma.materialLoss.count({ where: { materialId: id } }),
    ]);

    if (entryCount > 0 || consumptionCount > 0 || lossCount > 0) {
      throw new DomainException(
        HttpStatus.CONFLICT,
        'MATERIAL_HAS_MOVEMENTS',
        'Cannot delete material because it already has inventory movements.',
      );
    }

    await this.prisma.material.delete({ where: { id } });
    return { deleted: true, id };
  }
}
