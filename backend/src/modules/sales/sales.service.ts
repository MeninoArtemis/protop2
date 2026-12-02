import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, Sale } from '@prisma/client';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { formatIsoDate, parseIsoDate, round2, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { ProductsService } from '../products/products.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly productsService: ProductsService,
  ) {}

  private toResponse(sale: Sale) {
    const quantity = toNum(sale.quantity);
    const unitPrice = toNum(sale.unitPrice);
    const discount = toNum(sale.discount);
    const grossAmount = round2(quantity * unitPrice);

    return {
      id: sale.id,
      date: formatIsoDate(sale.date),
      productId: sale.productId,
      productName: sale.productName,
      unit: sale.unit,
      quantity,
      unitPrice,
      discount,
      grossAmount,
      totalAmount: round2(Math.max(0, grossAmount - discount)),
      customer: sale.customer,
      isPaid: sale.isPaid,
      dueDate: formatIsoDate(sale.dueDate),
      notes: sale.notes,
      createdById: sale.createdById,
      createdAt: sale.createdAt,
      updatedAt: sale.updatedAt,
    };
  }

  private validateDiscount(quantity: number, unitPrice: number, discount: number) {
    const grossAmount = round2(quantity * unitPrice);
    if (discount > grossAmount) {
      throw new DomainException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'DISCOUNT_EXCEEDS_GROSS_TOTAL',
        'Discount cannot exceed gross sale value.',
      );
    }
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

  async findAll(query: PeriodQueryDto) {
    const trimmed = query.search?.trim();
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);

    const sales = await this.prisma.sale.findMany({
      where: {
        ...(query.from || query.to ? { date: dateFilter } : {}),
        ...(trimmed
          ? {
              OR: [
                { productName: { contains: trimmed, mode: 'insensitive' } },
                { customer: { contains: trimmed, mode: 'insensitive' } },
                { notes: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    return sales.map((sale) => this.toResponse(sale));
  }

  async create(dto: CreateSaleDto, userId: string) {
    const discount = dto.discount ?? 0;
    this.validateDiscount(dto.quantity, dto.unitPrice, discount);

    const resolved = await this.resolveProduct(dto.productId, dto.productName);
    const isPaid = dto.isPaid ?? true;
    const dueDate = isPaid ? null : dto.dueDate ? parseIsoDate(dto.dueDate) : null;

    const created = await this.prisma.sale.create({
      data: {
        date: parseIsoDate(dto.date),
        productId: resolved.productId,
        productName: resolved.productName,
        unit: dto.unit?.trim() || resolved.unit || 'pct',
        quantity: dto.quantity,
        unitPrice: dto.unitPrice,
        discount,
        customer: dto.customer?.trim() || null,
        isPaid,
        dueDate,
        notes: dto.notes?.trim() || null,
        createdById: userId,
      },
    });

    return this.toResponse(created);
  }

  async update(id: string, dto: UpdateSaleDto) {
    const existing = await this.prisma.sale.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'SALE_NOT_FOUND', 'Sale not found.');
    }

    const nextQuantity = dto.quantity ?? toNum(existing.quantity);
    const nextUnitPrice = dto.unitPrice ?? toNum(existing.unitPrice);
    const nextDiscount = dto.discount ?? toNum(existing.discount);
    this.validateDiscount(nextQuantity, nextUnitPrice, nextDiscount);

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

    const nextIsPaid = dto.isPaid ?? existing.isPaid;
    let nextDueDate: Date | null | undefined;
    if (nextIsPaid) {
      nextDueDate = null;
    } else if (dto.dueDate !== undefined) {
      nextDueDate = dto.dueDate ? parseIsoDate(dto.dueDate) : null;
    }

    const updated = await this.prisma.sale.update({
      where: { id },
      data: {
        ...(dto.date !== undefined ? { date: parseIsoDate(dto.date) } : {}),
        productId,
        productName,
        ...(dto.unit !== undefined ? { unit: dto.unit.trim() } : {}),
        ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
        ...(dto.unitPrice !== undefined ? { unitPrice: dto.unitPrice } : {}),
        ...(dto.discount !== undefined ? { discount: dto.discount } : {}),
        ...(dto.customer !== undefined
          ? { customer: dto.customer ? dto.customer.trim() : null }
          : {}),
        ...(dto.isPaid !== undefined ? { isPaid: nextIsPaid } : {}),
        ...(nextDueDate !== undefined ? { dueDate: nextDueDate } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes ? dto.notes.trim() : null } : {}),
      },
    });

    return this.toResponse(updated);
  }

  async togglePaid(id: string) {
    const existing = await this.prisma.sale.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'SALE_NOT_FOUND', 'Sale not found.');
    }

    const nextIsPaid = !existing.isPaid;
    const updated = await this.prisma.sale.update({
      where: { id },
      data: {
        isPaid: nextIsPaid,
        dueDate: nextIsPaid ? null : existing.dueDate,
      },
    });

    return this.toResponse(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.sale.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'SALE_NOT_FOUND', 'Sale not found.');
    }

    await this.prisma.sale.delete({ where: { id } });
    return { deleted: true, id };
  }
}
