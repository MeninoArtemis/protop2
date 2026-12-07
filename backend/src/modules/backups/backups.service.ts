import { HttpStatus, Injectable } from '@nestjs/common';
import { DomainException } from '../../common/exceptions/domain.exception';
import {
  formatIsoDate,
  parseIsoDate,
  round2,
  round3,
  toNum,
} from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { ResetDataDto } from './dto/reset-data.dto';
import { normalizeBackupPayload } from './legacy-import.mapper';

function csvEscape(val: unknown): string {
  if (val === null || val === undefined) return '';
  let str = String(val);
  if (typeof val === 'string' && /^[\t\r ]*[=+\-@]/.test(str)) str = `'${str}`;
  if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

@Injectable()
export class BackupsService {
  constructor(private readonly prisma: PrismaService) {}

  async exportJson() {
    const [
      materials,
      entries,
      consumptions,
      losses,
      products,
      productions,
      sales,
      expenses,
      partnerCredits,
    ] = await Promise.all([
      this.prisma.material.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.materialEntry.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.materialConsumption.findMany({
        orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.materialLoss.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.product.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.production.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.sale.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.expense.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.partnerCredit.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
    ]);

    return {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      materials: materials.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        unit: m.unit,
        minStock: round3(toNum(m.minStock)),
        supplier: m.supplier,
      })),
      entries: entries.map((e) => ({
        id: e.id,
        date: formatIsoDate(e.date),
        materialId: e.materialId,
        quantity: round3(toNum(e.quantity)),
        unitCost: toNum(e.unitCost),
        extraCost: round2(toNum(e.extraCost)),
        supplier: e.supplier,
        isPaid: e.isPaid,
        dueDate: formatIsoDate(e.dueDate),
      })),
      consumptions: consumptions.map((c) => ({
        id: c.id,
        date: formatIsoDate(c.date),
        materialId: c.materialId,
        quantity: round3(toNum(c.quantity)),
        area: c.area,
        totalCost: round2(toNum(c.totalCost)),
      })),
      losses: losses.map((l) => ({
        id: l.id,
        date: formatIsoDate(l.date),
        materialId: l.materialId,
        quantity: round3(toNum(l.quantity)),
        area: l.area,
        kind: l.kind,
        reason: l.reason,
        totalCost: round2(toNum(l.totalCost)),
      })),
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        unit: p.unit,
        defaultGoal: p.defaultGoal !== null ? round3(toNum(p.defaultGoal)) : null,
      })),
      productions: productions.map((pr) => ({
        id: pr.id,
        date: formatIsoDate(pr.date),
        line: pr.line,
        productId: pr.productId,
        productName: pr.productName,
        unit: pr.unit,
        area: pr.area,
        quantity: round3(toNum(pr.quantity)),
        goal: pr.goal !== null ? round3(toNum(pr.goal)) : null,
        notes: pr.notes,
      })),
      sales: sales.map((s) => ({
        id: s.id,
        date: formatIsoDate(s.date),
        productId: s.productId,
        productName: s.productName,
        unit: s.unit,
        quantity: round3(toNum(s.quantity)),
        unitPrice: toNum(s.unitPrice),
        discount: round2(toNum(s.discount)),
        customer: s.customer,
        isPaid: s.isPaid,
        dueDate: formatIsoDate(s.dueDate),
        notes: s.notes,
      })),
      expenses: expenses.map((x) => ({
        id: x.id,
        date: formatIsoDate(x.date),
        kind: x.kind,
        category: x.category,
        description: x.description,
        amount: round2(toNum(x.amount)),
        isPaid: x.isPaid,
        dueDate: formatIsoDate(x.dueDate),
      })),
      partnerCredits: partnerCredits.map((cr) => ({
        id: cr.id,
        date: formatIsoDate(cr.date),
        partnerName: cr.partnerName,
        description: cr.description,
        amount: round2(toNum(cr.amount)),
      })),
    };
  }

  async importJson(rawPayload: unknown, userId: string) {
    const normalized = normalizeBackupPayload(rawPayload);

    // Validate that no material ends up with negative stock
    const stockByMaterial = new Map<string, number>();
    const materialNameById = new Map<string, string>();
    for (const m of normalized.materials) {
      stockByMaterial.set(m.id, 0);
      materialNameById.set(m.id, m.name);
    }
    for (const e of normalized.entries) {
      stockByMaterial.set(e.materialId, (stockByMaterial.get(e.materialId) || 0) + e.quantity);
    }
    for (const c of normalized.consumptions) {
      stockByMaterial.set(c.materialId, (stockByMaterial.get(c.materialId) || 0) - c.quantity);
    }
    for (const l of normalized.losses) {
      stockByMaterial.set(l.materialId, (stockByMaterial.get(l.materialId) || 0) - l.quantity);
    }

    for (const [materialId, stock] of stockByMaterial.entries()) {
      if (round3(stock) < 0) {
        throw new DomainException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          'NEGATIVE_STOCK_NOT_ALLOWED',
          `Backup would result in negative stock (${round3(stock)}) for material '${materialNameById.get(materialId) || materialId}'.`,
        );
      }
    }

    await this.prisma.$transaction(async (tx) => {
      // Clear only the 9 operational tables (NEVER users or user_sessions)
      await tx.materialConsumption.deleteMany();
      await tx.materialLoss.deleteMany();
      await tx.materialEntry.deleteMany();
      await tx.production.deleteMany();
      await tx.sale.deleteMany();
      await tx.expense.deleteMany();
      await tx.partnerCredit.deleteMany();
      await tx.material.deleteMany();
      await tx.product.deleteMany();

      if (normalized.materials.length > 0) {
        await tx.material.createMany({
          data: normalized.materials.map((m) => ({
            id: m.id,
            name: m.name,
            category: m.category,
            unit: m.unit,
            minStock: m.minStock,
            supplier: m.supplier,
          })),
        });
      }

      if (normalized.products.length > 0) {
        await tx.product.createMany({
          data: normalized.products.map((p) => ({
            id: p.id,
            name: p.name,
            unit: p.unit,
            defaultGoal: p.defaultGoal,
          })),
        });
      }

      if (normalized.entries.length > 0) {
        await tx.materialEntry.createMany({
          data: normalized.entries.map((e) => ({
            id: e.id,
            date: parseIsoDate(e.date),
            materialId: e.materialId,
            quantity: e.quantity,
            unitCost: e.unitCost,
            extraCost: e.extraCost,
            supplier: e.supplier,
            isPaid: e.isPaid,
            dueDate: e.dueDate ? parseIsoDate(e.dueDate) : null,
            createdById: userId,
          })),
        });
      }

      if (normalized.consumptions.length > 0) {
        await tx.materialConsumption.createMany({
          data: normalized.consumptions.map((c) => ({
            id: c.id,
            date: parseIsoDate(c.date),
            materialId: c.materialId,
            quantity: c.quantity,
            area: c.area,
            totalCost: c.totalCost,
            createdById: userId,
          })),
        });
      }

      if (normalized.losses.length > 0) {
        await tx.materialLoss.createMany({
          data: normalized.losses.map((l) => ({
            id: l.id,
            date: parseIsoDate(l.date),
            materialId: l.materialId,
            quantity: l.quantity,
            area: l.area,
            kind: l.kind,
            reason: l.reason,
            totalCost: l.totalCost,
            createdById: userId,
          })),
        });
      }

      if (normalized.productions.length > 0) {
        await tx.production.createMany({
          data: normalized.productions.map((pr) => ({
            id: pr.id,
            date: parseIsoDate(pr.date),
            line: pr.line,
            productId: pr.productId,
            productName: pr.productName,
            unit: pr.unit,
            area: pr.area,
            quantity: pr.quantity,
            goal: pr.goal,
            notes: pr.notes,
            createdById: userId,
          })),
        });
      }

      if (normalized.sales.length > 0) {
        await tx.sale.createMany({
          data: normalized.sales.map((s) => ({
            id: s.id,
            date: parseIsoDate(s.date),
            productId: s.productId,
            productName: s.productName,
            unit: s.unit,
            quantity: s.quantity,
            unitPrice: s.unitPrice,
            discount: s.discount,
            customer: s.customer,
            isPaid: s.isPaid,
            dueDate: s.dueDate ? parseIsoDate(s.dueDate) : null,
            notes: s.notes,
            createdById: userId,
          })),
        });
      }

      if (normalized.expenses.length > 0) {
        await tx.expense.createMany({
          data: normalized.expenses.map((x) => ({
            id: x.id,
            date: parseIsoDate(x.date),
            kind: x.kind,
            category: x.category,
            description: x.description,
            amount: x.amount,
            isPaid: x.isPaid,
            dueDate: x.dueDate ? parseIsoDate(x.dueDate) : null,
            createdById: userId,
          })),
        });
      }

      if (normalized.partnerCredits.length > 0) {
        await tx.partnerCredit.createMany({
          data: normalized.partnerCredits.map((cr) => ({
            id: cr.id,
            date: parseIsoDate(cr.date),
            partnerName: cr.partnerName,
            description: cr.description,
            amount: cr.amount,
            createdById: userId,
          })),
        });
      }
    }, { maxWait: 10_000, timeout: 60_000 });

    return {
      imported: true,
      counts: {
        materials: normalized.materials.length,
        entries: normalized.entries.length,
        consumptions: normalized.consumptions.length,
        losses: normalized.losses.length,
        products: normalized.products.length,
        productions: normalized.productions.length,
        sales: normalized.sales.length,
        expenses: normalized.expenses.length,
        partnerCredits: normalized.partnerCredits.length,
      },
    };
  }

  async exportCsv(): Promise<string> {
    const [entries, consumptions, losses, productions, sales, expenses, partnerCredits] =
      await Promise.all([
        this.prisma.materialEntry.findMany({
          include: { material: true },
          orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
        }),
        this.prisma.materialConsumption.findMany({
          include: { material: true },
          orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
        }),
        this.prisma.materialLoss.findMany({
          include: { material: true },
          orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
        }),
        this.prisma.production.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
        this.prisma.sale.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
        this.prisma.expense.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
        this.prisma.partnerCredit.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
      ]);

    const rows: string[] = [
      'Section;Date;Reference;CategoryOrArea;Description;Quantity;Unit;Amount;Status;DueDate',
    ];

    const pushRow = (cols: unknown[]) => {
      rows.push(cols.map(csvEscape).join(';'));
    };

    for (const e of entries) {
      const qty = round3(toNum(e.quantity));
      const total = round2(qty * toNum(e.unitCost) + toNum(e.extraCost));
      pushRow([
        'MATERIAL_ENTRY',
        formatIsoDate(e.date),
        e.material.name,
        e.supplier ?? '',
        `Purchase (${e.material.name})`,
        qty,
        e.material.unit,
        total,
        e.isPaid ? 'PAID' : 'OPEN',
        formatIsoDate(e.dueDate) ?? '',
      ]);
    }

    for (const c of consumptions) {
      pushRow([
        'MATERIAL_CONSUMPTION',
        formatIsoDate(c.date),
        c.material.name,
        c.area,
        `Consumption (${c.material.name})`,
        round3(toNum(c.quantity)),
        c.material.unit,
        round2(toNum(c.totalCost)),
        'RECORDED',
        '',
      ]);
    }

    for (const l of losses) {
      pushRow([
        'MATERIAL_LOSS',
        formatIsoDate(l.date),
        l.material.name,
        l.area,
        `${l.kind}: ${l.reason}`,
        round3(toNum(l.quantity)),
        l.material.unit,
        round2(toNum(l.totalCost)),
        l.kind,
        '',
      ]);
    }

    for (const pr of productions) {
      pushRow([
        'PRODUCTION',
        formatIsoDate(pr.date),
        pr.productName,
        `${pr.line} / ${pr.area}`,
        pr.notes ?? '',
        round3(toNum(pr.quantity)),
        pr.unit,
        '',
        'PRODUCED',
        '',
      ]);
    }

    for (const s of sales) {
      const qty = round3(toNum(s.quantity));
      const total = round2(Math.max(0, qty * toNum(s.unitPrice) - toNum(s.discount)));
      pushRow([
        'SALE',
        formatIsoDate(s.date),
        s.productName,
        s.customer ?? '',
        s.notes ?? '',
        qty,
        s.unit,
        total,
        s.isPaid ? 'PAID' : 'OPEN',
        formatIsoDate(s.dueDate) ?? '',
      ]);
    }

    for (const x of expenses) {
      pushRow([
        'EXPENSE',
        formatIsoDate(x.date),
        x.kind,
        x.category,
        x.description,
        '',
        '',
        round2(toNum(x.amount)),
        x.isPaid ? 'PAID' : 'OPEN',
        formatIsoDate(x.dueDate) ?? '',
      ]);
    }

    for (const cr of partnerCredits) {
      pushRow([
        'PARTNER_CREDIT',
        formatIsoDate(cr.date),
        cr.partnerName,
        'Capital',
        cr.description,
        '',
        '',
        round2(toNum(cr.amount)),
        'RECORDED',
        '',
      ]);
    }

    return `\ufeff${rows.join('\r\n')}`;
  }

  async reset(dto: ResetDataDto) {
    if (dto.confirm !== 'RESET_ALL_DATA') {
      throw new DomainException(
        HttpStatus.BAD_REQUEST,
        'INVALID_CONFIRMATION',
        'Confirmation must be exactly RESET_ALL_DATA.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      // Clear only the 9 operational tables (NEVER users or user_sessions)
      await tx.materialConsumption.deleteMany();
      await tx.materialLoss.deleteMany();
      await tx.materialEntry.deleteMany();
      await tx.production.deleteMany();
      await tx.sale.deleteMany();
      await tx.expense.deleteMany();
      await tx.partnerCredit.deleteMany();
      await tx.material.deleteMany();
      await tx.product.deleteMany();
    }, { maxWait: 10_000, timeout: 30_000 });

    return { reset: true };
  }
}
