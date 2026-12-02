import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, Production } from '@prisma/client';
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
import { ProductsService } from '../products/products.service';
import { CreateProductionDto } from './dto/create-production.dto';
import { ProductionQueryDto } from './dto/production-query.dto';
import { UpdateProductionDto } from './dto/update-production.dto';

@Injectable()
export class ProductionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly productsService: ProductsService,
  ) {}

  private toResponse(prod: Production) {
    const quantity = toNum(prod.quantity);
    const goal = prod.goal !== null ? toNum(prod.goal) : null;

    return {
      id: prod.id,
      date: formatIsoDate(prod.date),
      line: prod.line,
      productId: prod.productId,
      productName: prod.productName,
      unit: prod.unit,
      area: prod.area,
      quantity,
      goal,
      goalAttainmentPct: goal !== null && goal > 0 ? Math.round((quantity / goal) * 100) : null,
      notes: prod.notes,
      createdById: prod.createdById,
      createdAt: prod.createdAt,
      updatedAt: prod.updatedAt,
    };
  }

  private async resolveProduct(productId: string | null | undefined, productName: string) {
    if (productId) {
      const byId = await this.prisma.product.findUnique({ where: { id: productId } });
      if (byId) {
        return {
          productId: byId.id,
          productName: byId.name,
          unit: byId.unit,
        };
      }
    }

    const matched = await this.productsService.findMatchingProduct(productName);
    if (matched) {
      return {
        productId: matched.id,
        productName: matched.name,
        unit: matched.unit,
      };
    }

    return {
      productId: null,
      productName: productName.trim(),
      unit: undefined,
    };
  }

  async findAll(query: ProductionQueryDto) {
    const trimmed = query.search?.trim();
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);

    const productions = await this.prisma.production.findMany({
      where: {
        ...(query.from || query.to ? { date: dateFilter } : {}),
        ...(query.line?.trim()
          ? { line: { equals: query.line.trim(), mode: 'insensitive' } }
          : {}),
        ...(query.area?.trim()
          ? { area: { equals: query.area.trim(), mode: 'insensitive' } }
          : {}),
        ...(trimmed
          ? {
              OR: [
                { productName: { contains: trimmed, mode: 'insensitive' } },
                { line: { contains: trimmed, mode: 'insensitive' } },
                { area: { contains: trimmed, mode: 'insensitive' } },
                { notes: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    return productions.map((p) => this.toResponse(p));
  }

  async getFinishedStock() {
    const [products, productions, sales] = await Promise.all([
      this.prisma.product.findMany({ select: { name: true, unit: true } }),
      this.prisma.production.findMany({
        select: { productName: true, unit: true, quantity: true },
      }),
      this.prisma.sale.findMany({
        select: { productName: true, unit: true, quantity: true },
      }),
    ]);

    const acc = new Map<
      string,
      { productName: string; unit: string; producedQuantity: number; soldQuantity: number }
    >();

    const ensure = (name: string, unit: string) => {
      const key = name.trim().toLowerCase();
      if (!acc.has(key)) {
        acc.set(key, {
          productName: name.trim(),
          unit: unit || 'pct',
          producedQuantity: 0,
          soldQuantity: 0,
        });
      }
      return acc.get(key)!;
    };

    for (const p of products) {
      ensure(p.name, p.unit);
    }
    for (const prod of productions) {
      const item = ensure(prod.productName, prod.unit);
      item.producedQuantity += toNum(prod.quantity);
    }
    for (const sale of sales) {
      const item = ensure(sale.productName, sale.unit);
      item.soldQuantity += toNum(sale.quantity);
    }

    return [...acc.values()]
      .map((item) => {
        const producedQuantity = round3(item.producedQuantity);
        const soldQuantity = round3(item.soldQuantity);
        const stockQuantity = round3(producedQuantity - soldQuantity);
        const status =
          stockQuantity > 0 ? 'AVAILABLE' : stockQuantity === 0 ? 'ZERO' : 'OVER_SOLD';

        return {
          productName: item.productName,
          unit: item.unit,
          producedQuantity,
          soldQuantity,
          stockQuantity,
          status,
        };
      })
      .sort((a, b) => a.productName.localeCompare(b.productName));
  }

  async getUnitCosts(query: PeriodQueryDto) {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);
    const hasDateFilter = Boolean(query.from || query.to);

    const [productions, consumptions] = await Promise.all([
      this.prisma.production.findMany({
        where: hasDateFilter ? { date: dateFilter } : undefined,
        select: { area: true, unit: true, quantity: true },
      }),
      this.prisma.materialConsumption.findMany({
        where: hasDateFilter ? { date: dateFilter } : undefined,
        select: { area: true, totalCost: true },
      }),
    ]);

    const areas = new Map<
      string,
      { area: string; producedQuantity: number; units: Set<string>; materialCost: number }
    >();

    const ensure = (areaLabel: string) => {
      const trimmed = areaLabel.trim();
      const key = trimmed.toLowerCase();
      if (!areas.has(key)) {
        areas.set(key, {
          area: trimmed,
          producedQuantity: 0,
          units: new Set<string>(),
          materialCost: 0,
        });
      }
      return areas.get(key)!;
    };

    for (const prod of productions) {
      const bucket = ensure(prod.area);
      bucket.producedQuantity += toNum(prod.quantity);
      if (prod.unit) bucket.units.add(prod.unit);
    }

    for (const cons of consumptions) {
      const bucket = ensure(cons.area);
      bucket.materialCost += toNum(cons.totalCost);
    }

    return [...areas.values()]
      .filter((bucket) => bucket.producedQuantity > 0)
      .map((bucket) => {
        const producedQuantity = round3(bucket.producedQuantity);
        const materialCost = round2(bucket.materialCost);
        const unit = bucket.units.size === 1 ? [...bucket.units][0] : null;
        const costPerUnit =
          unit !== null && producedQuantity > 0 && materialCost > 0
            ? round2(materialCost / producedQuantity)
            : null;

        return {
          area: bucket.area,
          producedQuantity,
          unit,
          materialCost,
          costPerUnit,
        };
      })
      .sort((a, b) => a.area.localeCompare(b.area));
  }

  async create(dto: CreateProductionDto, userId: string) {
    const resolved = await this.resolveProduct(dto.productId, dto.productName);

    const created = await this.prisma.production.create({
      data: {
        date: parseIsoDate(dto.date),
        line: dto.line.trim(),
        productId: resolved.productId,
        productName: resolved.productName,
        unit: dto.unit?.trim() || resolved.unit || 'pct',
        area: dto.area.trim(),
        quantity: dto.quantity,
        goal: dto.goal ?? null,
        notes: dto.notes?.trim() || null,
        createdById: userId,
      },
    });

    return this.toResponse(created);
  }

  async update(id: string, dto: UpdateProductionDto) {
    const existing = await this.prisma.production.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'PRODUCTION_NOT_FOUND',
        'Production record not found.',
      );
    }

    let productId = existing.productId;
    let productName = existing.productName;
    if (dto.productId !== undefined || dto.productName !== undefined) {
      const resolved = await this.resolveProduct(
        dto.productId,
        dto.productName ?? existing.productName,
      );
      productId = resolved.productId;
      productName = resolved.productName;
    }

    const updated = await this.prisma.production.update({
      where: { id },
      data: {
        ...(dto.date !== undefined ? { date: parseIsoDate(dto.date) } : {}),
        ...(dto.line !== undefined ? { line: dto.line.trim() } : {}),
        productId,
        productName,
        ...(dto.unit !== undefined ? { unit: dto.unit.trim() } : {}),
        ...(dto.area !== undefined ? { area: dto.area.trim() } : {}),
        ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
        ...(dto.goal !== undefined ? { goal: dto.goal } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes ? dto.notes.trim() : null } : {}),
      },
    });

    return this.toResponse(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.production.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'PRODUCTION_NOT_FOUND',
        'Production record not found.',
      );
    }

    await this.prisma.production.delete({ where: { id } });
    return { deleted: true, id };
  }
}
