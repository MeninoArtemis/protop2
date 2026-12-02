import { Injectable } from '@nestjs/common';
import { ExpenseKind, LossKind, Prisma } from '@prisma/client';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { parseIsoDate, round2, round3, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import {
  EMPTY_MATERIAL_STATS,
  InventoryLedgerService,
} from '../inventory-ledger/inventory-ledger.service';

export interface ChartItem {
  label: string;
  value: number;
}

function buildTopRanking(
  entries: Iterable<[string, number]>,
  limit = 6,
  precision: 2 | 3 = 2,
): ChartItem[] {
  const roundFn = precision === 3 ? round3 : round2;
  return Array.from(entries)
    .map(([label, value]) => ({ label, value: roundFn(value) }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
    .slice(0, limit);
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryLedger: InventoryLedgerService,
  ) {}

  async getSummary(query: PeriodQueryDto) {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);
    const periodWhere = query.from || query.to ? { date: dateFilter } : {};

    const [
      sales,
      entries,
      consumptions,
      losses,
      expenses,
      partnerCredits,
      productions,
      unpaidSales,
      unpaidEntries,
      unpaidExpenses,
      materials,
      statsMap,
    ] = await Promise.all([
      this.prisma.sale.findMany({ where: periodWhere }),
      this.prisma.materialEntry.findMany({ where: periodWhere }),
      this.prisma.materialConsumption.findMany({ where: periodWhere }),
      this.prisma.materialLoss.findMany({ where: periodWhere }),
      this.prisma.expense.findMany({ where: periodWhere }),
      this.prisma.partnerCredit.findMany({ where: periodWhere }),
      this.prisma.production.findMany({ where: periodWhere }),
      this.prisma.sale.findMany({
        where: { isPaid: false },
        select: { quantity: true, unitPrice: true, discount: true },
      }),
      this.prisma.materialEntry.findMany({
        where: { isPaid: false },
        select: { quantity: true, unitCost: true, extraCost: true },
      }),
      this.prisma.expense.findMany({
        where: { isPaid: false },
        select: { amount: true },
      }),
      this.prisma.material.findMany({ orderBy: { name: 'asc' } }),
      this.inventoryLedger.getAllMaterialsStatsMap(),
    ]);

    let revenue = 0;
    const salesByProductMap = new Map<string, number>();
    const salesByCustomerMap = new Map<string, number>();

    for (const sale of sales) {
      const gross = toNum(sale.quantity) * toNum(sale.unitPrice);
      const net = Math.max(0, gross - toNum(sale.discount));
      revenue += net;

      const productKey = sale.productName.trim() || 'Unspecified';
      salesByProductMap.set(productKey, (salesByProductMap.get(productKey) || 0) + net);

      const customerKey = sale.customer?.trim() || 'Walk-in / Unspecified';
      salesByCustomerMap.set(customerKey, (salesByCustomerMap.get(customerKey) || 0) + net);
    }
    revenue = round2(revenue);

    let materialPurchasesSpend = 0;
    for (const entry of entries) {
      materialPurchasesSpend += toNum(entry.quantity) * toNum(entry.unitCost) + toNum(entry.extraCost);
    }
    materialPurchasesSpend = round2(materialPurchasesSpend);

    let materialConsumptionCost = 0;
    const consumptionByAreaMap = new Map<string, number>();
    for (const consumption of consumptions) {
      const cost = toNum(consumption.totalCost);
      materialConsumptionCost += cost;
      const areaKey = consumption.area.trim() || 'Production';
      consumptionByAreaMap.set(areaKey, (consumptionByAreaMap.get(areaKey) || 0) + cost);
    }
    materialConsumptionCost = round2(materialConsumptionCost);

    let recyclableLossCost = 0;
    let definitiveLossCost = 0;
    const lossesByReasonMap = new Map<string, number>();
    for (const loss of losses) {
      const cost = toNum(loss.totalCost);
      if (loss.kind === LossKind.RECYCLABLE) {
        recyclableLossCost += cost;
      } else {
        definitiveLossCost += cost;
      }
      const reasonKey = loss.reason.trim() || 'Unspecified';
      lossesByReasonMap.set(reasonKey, (lossesByReasonMap.get(reasonKey) || 0) + cost);
    }
    recyclableLossCost = round2(recyclableLossCost);
    definitiveLossCost = round2(definitiveLossCost);
    const materialLossCost = round2(recyclableLossCost + definitiveLossCost);

    let operationalExpenses = 0;
    let investments = 0;
    for (const expense of expenses) {
      const amount = toNum(expense.amount);
      if (expense.kind === ExpenseKind.INVESTMENT) {
        investments += amount;
      } else {
        operationalExpenses += amount;
      }
    }
    operationalExpenses = round2(operationalExpenses);
    investments = round2(investments);

    const factorySpend = round2(materialConsumptionCost + materialLossCost + operationalExpenses);
    const operationalResult = round2(revenue - factorySpend);
    const profitMarginPct = revenue > 0 ? round2((operationalResult / revenue) * 100) : null;

    const partnerCreditsPeriod = round2(
      partnerCredits.reduce((sum, credit) => sum + toNum(credit.amount), 0),
    );
    const netCashWithPartnerAndInvestments = round2(
      operationalResult + partnerCreditsPeriod - investments,
    );

    const receivablesTotal = round2(
      unpaidSales.reduce((sum, sale) => {
        const net = Math.max(0, toNum(sale.quantity) * toNum(sale.unitPrice) - toNum(sale.discount));
        return sum + net;
      }, 0),
    );

    const unpaidEntriesTotal = unpaidEntries.reduce(
      (sum, entry) => sum + toNum(entry.quantity) * toNum(entry.unitCost) + toNum(entry.extraCost),
      0,
    );
    const unpaidExpensesTotal = unpaidExpenses.reduce(
      (sum, expense) => sum + toNum(expense.amount),
      0,
    );
    const payablesTotal = round2(unpaidEntriesTotal + unpaidExpensesTotal);

    let inventoryCostValue = 0;
    const lowStockAlerts: Array<{
      materialId: string;
      name: string;
      unit: string;
      stock: number;
      minStock: number;
      deficit: number;
    }> = [];

    for (const material of materials) {
      const stats = statsMap.get(material.id) ?? EMPTY_MATERIAL_STATS;
      inventoryCostValue += stats.stockValue;
      const minStock = round3(toNum(material.minStock));
      if (minStock > 0 && stats.stock <= minStock) {
        lowStockAlerts.push({
          materialId: material.id,
          name: material.name,
          unit: material.unit,
          stock: stats.stock,
          minStock,
          deficit: round3(Math.max(0, minStock - stats.stock)),
        });
      }
    }
    inventoryCostValue = round2(inventoryCostValue);

    const productionByLineMap = new Map<string, number>();
    const productionByProductMap = new Map<string, number>();
    const productionByAreaMap = new Map<string, number>();

    for (const production of productions) {
      const qty = toNum(production.quantity);
      const lineKey = production.line.trim() || 'Line 1';
      productionByLineMap.set(lineKey, (productionByLineMap.get(lineKey) || 0) + qty);

      const productKey = production.productName.trim() || 'Unspecified';
      productionByProductMap.set(productKey, (productionByProductMap.get(productKey) || 0) + qty);

      const areaKey = production.area.trim() || 'Production';
      productionByAreaMap.set(areaKey, (productionByAreaMap.get(areaKey) || 0) + qty);
    }

    return {
      period: {
        from: query.from ?? null,
        to: query.to ?? null,
      },
      revenue,
      materialPurchasesSpend,
      materialConsumptionCost,
      materialLossCost,
      recyclableLossCost,
      definitiveLossCost,
      operationalExpenses,
      investments,
      factorySpend,
      operationalResult,
      profitMarginPct,
      partnerCreditsPeriod,
      netCashWithPartnerAndInvestments,
      receivablesTotal,
      payablesTotal,
      inventoryCostValue,
      lowStockAlerts,
      charts: {
        productionByLine: buildTopRanking(productionByLineMap.entries(), 6, 3),
        productionByProduct: buildTopRanking(productionByProductMap.entries(), 6, 3),
        salesByProduct: buildTopRanking(salesByProductMap.entries(), 6, 2),
        salesByCustomer: buildTopRanking(salesByCustomerMap.entries(), 6, 2),
        lossesByReason: buildTopRanking(lossesByReasonMap.entries(), 6, 2),
        consumptionByArea: buildTopRanking(consumptionByAreaMap.entries(), 6, 2),
        productionByArea: buildTopRanking(productionByAreaMap.entries(), 6, 3),
      },
    };
  }
}
