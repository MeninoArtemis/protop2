import { HttpStatus, Injectable } from '@nestjs/common';
import { Product } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private toResponse(product: Product) {
    return {
      id: product.id,
      name: product.name,
      unit: product.unit,
      defaultGoal: product.defaultGoal !== null ? toNum(product.defaultGoal) : null,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  async findMatchingProduct(name: string): Promise<Product | null> {
    const trimmed = name.trim();
    if (!trimmed) return null;
    return this.prisma.product.findFirst({
      where: { name: { equals: trimmed, mode: 'insensitive' } },
    });
  }

  /**
   * Resolves a product reference by ID or case-insensitive name, falling back to free-text.
   */
  async resolveProduct(
    productId: string | null | undefined,
    productName: string,
  ): Promise<{ productId: string | null; productName: string; unit: string | undefined }> {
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

    const matched = await this.findMatchingProduct(productName);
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

  async findAll(search?: string) {
    const trimmed = search?.trim();
    const products = await this.prisma.product.findMany({
      where: trimmed
        ? {
            name: { contains: trimmed, mode: 'insensitive' },
          }
        : undefined,
      orderBy: { name: 'asc' },
    });

    return products.map((product) => this.toResponse(product));
  }

  async create(dto: CreateProductDto) {
    const trimmedName = dto.name.trim();
    const conflict = await this.prisma.product.findFirst({
      where: { name: { equals: trimmedName, mode: 'insensitive' } },
    });
    if (conflict) {
      throw new DomainException(
        HttpStatus.CONFLICT,
        'PRODUCT_ALREADY_EXISTS',
        'A product with this name already exists.',
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: trimmedName,
          unit: dto.unit?.trim() || 'pct',
          defaultGoal: dto.defaultGoal ?? null,
        },
      });

      await tx.production.updateMany({
        where: {
          productId: null,
          productName: { equals: trimmedName, mode: 'insensitive' },
        },
        data: { productId: product.id, productName: product.name },
      });

      await tx.sale.updateMany({
        where: {
          productId: null,
          productName: { equals: trimmedName, mode: 'insensitive' },
        },
        data: { productId: product.id, productName: product.name },
      });

      return product;
    });

    return this.toResponse(created);
  }

  async update(id: string, dto: UpdateProductDto) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(HttpStatus.NOT_FOUND, 'PRODUCT_NOT_FOUND', 'Product not found.');
      }

      const nextName = dto.name ? dto.name.trim() : existing.name;
      if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
        const conflict = await tx.product.findFirst({
          where: { name: { equals: nextName, mode: 'insensitive' }, NOT: { id } },
        });
        if (conflict) {
          throw new DomainException(
            HttpStatus.CONFLICT,
            'PRODUCT_ALREADY_EXISTS',
            'A product with this name already exists.',
          );
        }
      }

      const product = await tx.product.update({
        where: { id },
        data: {
          name: nextName,
          ...(dto.unit !== undefined ? { unit: dto.unit.trim() || 'pct' } : {}),
          ...(dto.defaultGoal !== undefined ? { defaultGoal: dto.defaultGoal } : {}),
        },
      });

      if (nextName !== existing.name) {
        await tx.production.updateMany({
          where: {
            OR: [{ productId: id }, { productName: { equals: existing.name, mode: 'insensitive' } }],
          },
          data: { productId: id, productName: nextName },
        });
        await tx.sale.updateMany({
          where: {
            OR: [{ productId: id }, { productName: { equals: existing.name, mode: 'insensitive' } }],
          },
          data: { productId: id, productName: nextName },
        });
      }

      return product;
    });

    return this.toResponse(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    await this.prisma.product.delete({ where: { id } });
    return { deleted: true, id };
  }
}
