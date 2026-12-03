import { Injectable } from '@nestjs/common';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { formatIsoDate, round2, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';

export type DueStatus = 'OVERDUE' | 'DUE_TODAY' | 'ON_TIME' | 'NO_DUE_DATE';

export interface PayableItem {
  sourceType: 'MATERIAL_ENTRY' | 'EXPENSE' | 'SALE';
  sourceId: string;
  date: string | null;
  dueDate: string | null;
  dueStatus: DueStatus;
  description: string;
  amount: number;
}

export interface CashflowItem extends PayableItem {
  flow: 'PAYABLE' | 'RECEIVABLE';
}

export function computeDueStatus(dueDateStr: string | null, todayStr: string): DueStatus {
  if (!dueDateStr) return 'NO_DUE_DATE';
  if (dueDateStr < todayStr) return 'OVERDUE';
  if (dueDateStr === todayStr) return 'DUE_TODAY';
  return 'ON_TIME';
}

@Injectable()
export class PayablesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const todayStr = new Date().toISOString().slice(0, 10);

    const [unpaidEntries, unpaidExpenses] = await Promise.all([
      this.prisma.materialEntry.findMany({
        where: { isPaid: false },
        include: { material: true },
      }),
      this.prisma.expense.findMany({
        where: { isPaid: false },
      }),
    ]);

    const items: PayableItem[] = [];

    for (const entry of unpaidEntries) {
      const qty = toNum(entry.quantity);
      const amount = round2(qty * toNum(entry.unitCost) + toNum(entry.extraCost));
      const dueDate = formatIsoDate(entry.dueDate);
      const supplierPart = entry.supplier ? ` - ${entry.supplier}` : '';

      items.push({
        sourceType: 'MATERIAL_ENTRY',
        sourceId: entry.id,
        date: formatIsoDate(entry.date),
        dueDate,
        dueStatus: computeDueStatus(dueDate, todayStr),
        description: `${entry.material.name} (${qty} ${entry.material.unit})${supplierPart}`,
        amount,
      });
    }

    for (const expense of unpaidExpenses) {
      const amount = round2(toNum(expense.amount));
      const dueDate = formatIsoDate(expense.dueDate);

      items.push({
        sourceType: 'EXPENSE',
        sourceId: expense.id,
        date: formatIsoDate(expense.date),
        dueDate,
        dueStatus: computeDueStatus(dueDate, todayStr),
        description: `${expense.category}: ${expense.description}`,
        amount,
      });
    }

    items.sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        const cmp = a.dueDate.localeCompare(b.dueDate);
        if (cmp !== 0) return cmp;
      } else if (a.dueDate && !b.dueDate) {
        return -1;
      } else if (!a.dueDate && b.dueDate) {
        return 1;
      }
      return (a.date || '').localeCompare(b.date || '');
    });

    const totalPayable = round2(items.reduce((sum, item) => sum + item.amount, 0));

    return {
      items,
      totalPayable,
    };
  }

  async findCashflow(query: PeriodQueryDto) {
    const todayStr = new Date().toISOString().slice(0, 10);
    const [entries, expenses, sales] = await Promise.all([
      this.prisma.materialEntry.findMany({ where: { isPaid: false }, include: { material: true } }),
      this.prisma.expense.findMany({ where: { isPaid: false } }),
      this.prisma.sale.findMany({ where: { isPaid: false } }),
    ]);
    const items: CashflowItem[] = [
      ...entries.map(entry => {
        const date = formatIsoDate(entry.date);
        const dueDate = formatIsoDate(entry.dueDate);
        return {
          flow: 'PAYABLE' as const,
          sourceType: 'MATERIAL_ENTRY' as const,
          sourceId: entry.id,
          date,
          dueDate,
          dueStatus: computeDueStatus(dueDate, todayStr),
          description: `Compra: ${entry.material.name}${entry.supplier ? ` (${entry.supplier})` : ''}`,
          amount: round2(toNum(entry.quantity) * toNum(entry.unitCost) + toNum(entry.extraCost)),
        };
      }),
      ...expenses.map(expense => {
        const date = formatIsoDate(expense.date);
        const dueDate = formatIsoDate(expense.dueDate);
        return {
          flow: 'PAYABLE' as const,
          sourceType: 'EXPENSE' as const,
          sourceId: expense.id,
          date,
          dueDate,
          dueStatus: computeDueStatus(dueDate, todayStr),
          description: `${expense.category}: ${expense.description}`,
          amount: round2(toNum(expense.amount)),
        };
      }),
      ...sales.map(sale => {
        const date = formatIsoDate(sale.date);
        const dueDate = formatIsoDate(sale.dueDate);
        return {
          flow: 'RECEIVABLE' as const,
          sourceType: 'SALE' as const,
          sourceId: sale.id,
          date,
          dueDate,
          dueStatus: computeDueStatus(dueDate, todayStr),
          description: `Venda: ${sale.productName}${sale.customer ? ` (${sale.customer})` : ''}`,
          amount: round2(Math.max(0, toNum(sale.quantity) * toNum(sale.unitPrice) - toNum(sale.discount))),
        };
      }),
    ].filter(item => {
      const businessDate = item.dueDate || item.date || '';
      return (!query.from || businessDate >= query.from) && (!query.to || businessDate <= query.to);
    }).sort((a, b) => (a.dueDate || a.date || '').localeCompare(b.dueDate || b.date || ''));

    const totalPayable = round2(items.filter(item => item.flow === 'PAYABLE').reduce((total, item) => total + item.amount, 0));
    const totalReceivable = round2(items.filter(item => item.flow === 'RECEIVABLE').reduce((total, item) => total + item.amount, 0));
    return {
      period: { from: query.from ?? null, to: query.to ?? null },
      items,
      totalPayable,
      totalReceivable,
      projectedNet: round2(totalReceivable - totalPayable),
    };
  }
}
