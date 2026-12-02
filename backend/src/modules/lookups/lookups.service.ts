import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

const DEFAULT_EXPENSE_CATEGORIES = [
  'Energy',
  'Rent',
  'Payroll',
  'Maintenance',
  'Freight',
  'Taxes',
  'Machinery',
  'Other',
];

const DEFAULT_PRODUCTION_LINES = ['Line 1', 'Line 2'];

function uniqueSorted(values: (string | null | undefined)[]): string[] {
  const map = new Map<string, string>();
  for (const raw of values) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!map.has(key)) {
      map.set(key, trimmed);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
}

@Injectable()
export class LookupsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    const [consumptions, losses, productions, sales, partnerCredits, expenses] = await Promise.all([
      this.prisma.materialConsumption.findMany({
        select: { area: true },
        distinct: ['area'],
      }),
      this.prisma.materialLoss.findMany({
        select: { area: true },
        distinct: ['area'],
      }),
      this.prisma.production.findMany({
        select: { area: true, line: true },
      }),
      this.prisma.sale.findMany({
        select: { customer: true },
        distinct: ['customer'],
      }),
      this.prisma.partnerCredit.findMany({
        select: { partnerName: true },
        distinct: ['partnerName'],
      }),
      this.prisma.expense.findMany({
        select: { category: true },
        distinct: ['category'],
      }),
    ]);

    return {
      areas: uniqueSorted([
        ...consumptions.map((c) => c.area),
        ...losses.map((l) => l.area),
        ...productions.map((p) => p.area),
      ]),
      customers: uniqueSorted(sales.map((s) => s.customer)),
      partners: uniqueSorted(partnerCredits.map((c) => c.partnerName)),
      expenseCategories: uniqueSorted([
        ...DEFAULT_EXPENSE_CATEGORIES,
        ...expenses.map((e) => e.category),
      ]),
      productionLines: uniqueSorted([
        ...DEFAULT_PRODUCTION_LINES,
        ...productions.map((p) => p.line),
      ]),
    };
  }
}
