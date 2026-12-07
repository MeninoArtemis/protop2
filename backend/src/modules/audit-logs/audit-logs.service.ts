import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { parseIsoDate } from '../../common/utils/decimal.util';
import { AuditLogQueryDto } from './dto/audit-log-query.dto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: AuditLogQueryDto) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (query.from) createdAt.gte = parseIsoDate(query.from);
    if (query.to) {
      const endOfDay = parseIsoDate(query.to);
      endOfDay.setUTCHours(23, 59, 59, 999);
      createdAt.lte = endOfDay;
    }
    return this.prisma.auditLog.findMany({
      where: {
        ...(query.from || query.to ? { createdAt } : {}),
        ...(query.entity ? { entity: query.entity } : {}),
      },
      include: { actor: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: query.limit ?? 100,
    });
  }
}
