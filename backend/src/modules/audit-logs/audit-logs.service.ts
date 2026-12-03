import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditLogQueryDto } from './dto/audit-log-query.dto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: AuditLogQueryDto) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (query.from) createdAt.gte = new Date(`${query.from}T00:00:00.000Z`);
    if (query.to) createdAt.lte = new Date(`${query.to}T23:59:59.999Z`);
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
