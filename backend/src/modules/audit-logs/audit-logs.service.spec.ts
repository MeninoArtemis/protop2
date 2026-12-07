import { AuditLogsService } from './audit-logs.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('AuditLogsService', () => {
  it('accepts both YYYY-MM-DD and full ISO timestamps in date filters without Invalid Date', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = { auditLog: { findMany } } as unknown as PrismaService;
    const service = new AuditLogsService(prisma);

    await service.findAll({
      from: '2026-12-01T10:00:00Z',
      to: '2026-12-05',
      entity: 'sales',
      limit: 50,
    });

    expect(findMany).toHaveBeenCalledTimes(1);
    const callArg = findMany.mock.calls[0][0];
    expect(callArg.where.createdAt.gte).toEqual(new Date('2026-12-01T00:00:00.000Z'));
    expect(callArg.where.createdAt.lte).toEqual(new Date('2026-12-05T23:59:59.999Z'));
    expect(callArg.where.entity).toBe('sales');
    expect(callArg.take).toBe(50);
  });
});
