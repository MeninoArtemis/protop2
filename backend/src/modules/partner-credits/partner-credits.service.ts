import { HttpStatus, Injectable } from '@nestjs/common';
import { PartnerCredit, Prisma } from '@prisma/client';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { formatIsoDate, parseIsoDate, round2, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePartnerCreditDto } from './dto/create-partner-credit.dto';
import { UpdatePartnerCreditDto } from './dto/update-partner-credit.dto';

@Injectable()
export class PartnerCreditsService {
  constructor(private readonly prisma: PrismaService) {}

  private toResponse(credit: PartnerCredit) {
    return {
      id: credit.id,
      date: formatIsoDate(credit.date),
      partnerName: credit.partnerName,
      description: credit.description,
      amount: round2(toNum(credit.amount)),
      createdById: credit.createdById,
      createdAt: credit.createdAt,
      updatedAt: credit.updatedAt,
    };
  }

  async findAll(query: PeriodQueryDto) {
    const trimmed = query.search?.trim();
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);

    const [credits, allTimeAgg] = await Promise.all([
      this.prisma.partnerCredit.findMany({
        where: {
          ...(query.from || query.to ? { date: dateFilter } : {}),
          ...(trimmed
            ? {
                OR: [
                  { partnerName: { contains: trimmed, mode: 'insensitive' } },
                  { description: { contains: trimmed, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.partnerCredit.aggregate({
        _sum: { amount: true },
      }),
    ]);

    const items = credits.map((credit) => this.toResponse(credit));
    const periodTotal = round2(items.reduce((sum, item) => sum + item.amount, 0));
    const allTimeTotal = round2(toNum(allTimeAgg._sum.amount));

    return {
      items,
      periodTotal,
      allTimeTotal,
    };
  }

  async create(dto: CreatePartnerCreditDto, userId: string) {
    const created = await this.prisma.partnerCredit.create({
      data: {
        date: parseIsoDate(dto.date),
        partnerName: dto.partnerName?.trim() || 'Partner',
        description: dto.description.trim(),
        amount: round2(dto.amount),
        createdById: userId,
      },
    });

    return this.toResponse(created);
  }

  async update(id: string, dto: UpdatePartnerCreditDto) {
    const existing = await this.prisma.partnerCredit.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'PARTNER_CREDIT_NOT_FOUND',
        'Partner credit not found.',
      );
    }

    const updated = await this.prisma.partnerCredit.update({
      where: { id },
      data: {
        ...(dto.date !== undefined ? { date: parseIsoDate(dto.date) } : {}),
        ...(dto.partnerName !== undefined
          ? { partnerName: dto.partnerName.trim() || 'Partner' }
          : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.amount !== undefined ? { amount: round2(dto.amount) } : {}),
      },
    });

    return this.toResponse(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.partnerCredit.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'PARTNER_CREDIT_NOT_FOUND',
        'Partner credit not found.',
      );
    }

    await this.prisma.partnerCredit.delete({ where: { id } });
    return { deleted: true, id };
  }
}
