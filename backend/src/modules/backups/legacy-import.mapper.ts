import { HttpStatus } from '@nestjs/common';
import { ExpenseKind, LossKind } from '@prisma/client';
import { randomUUID } from 'crypto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { round2, round3, toNum } from '../../common/utils/decimal.util';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export interface NormalizedMaterial {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  minStock: number;
  supplier: string | null;
}

export interface NormalizedMaterialEntry {
  id: string;
  date: string;
  materialId: string;
  quantity: number;
  unitCost: number;
  extraCost: number;
  supplier: string | null;
  isPaid: boolean;
  dueDate: string | null;
}

export interface NormalizedMaterialConsumption {
  id: string;
  date: string;
  materialId: string;
  quantity: number;
  area: string;
  totalCost: number;
}

export interface NormalizedMaterialLoss {
  id: string;
  date: string;
  materialId: string;
  quantity: number;
  area: string;
  kind: LossKind;
  reason: string;
  totalCost: number;
}

export interface NormalizedProduct {
  id: string;
  name: string;
  unit: string;
  defaultGoal: number | null;
}

export interface NormalizedProduction {
  id: string;
  date: string;
  line: string;
  productId: string | null;
  productName: string;
  unit: string;
  area: string;
  quantity: number;
  goal: number | null;
  notes: string | null;
}

export interface NormalizedSale {
  id: string;
  date: string;
  productId: string | null;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  customer: string | null;
  isPaid: boolean;
  dueDate: string | null;
  notes: string | null;
}

export interface NormalizedExpense {
  id: string;
  date: string;
  kind: ExpenseKind;
  category: string;
  description: string;
  amount: number;
  isPaid: boolean;
  dueDate: string | null;
}

export interface NormalizedPartnerCredit {
  id: string;
  date: string;
  partnerName: string;
  description: string;
  amount: number;
}

export interface NormalizedBackupPayload {
  materials: NormalizedMaterial[];
  entries: NormalizedMaterialEntry[];
  consumptions: NormalizedMaterialConsumption[];
  losses: NormalizedMaterialLoss[];
  products: NormalizedProduct[];
  productions: NormalizedProduction[];
  sales: NormalizedSale[];
  expenses: NormalizedExpense[];
  partnerCredits: NormalizedPartnerCredit[];
}

function asRecord(val: unknown): Record<string, unknown> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) {
    return {};
  }
  return val as Record<string, unknown>;
}

function asArray(val: unknown): Record<string, unknown>[] {
  if (!Array.isArray(val)) return [];
  return val.filter((item) => item && typeof item === 'object' && !Array.isArray(item)) as Record<
    string,
    unknown
  >[];
}

function cleanString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeDate(val: unknown, fallbackToday: string): string {
  const str = cleanString(val);
  if (!str) return fallbackToday;
  const prefix = str.slice(0, 10);
  return ISO_DATE_REGEX.test(prefix) ? prefix : fallbackToday;
}

function normalizeOptionalDate(val: unknown): string | null {
  const str = cleanString(val);
  if (!str) return null;
  const prefix = str.slice(0, 10);
  return ISO_DATE_REGEX.test(prefix) ? prefix : null;
}

function normalizeBoolean(val: unknown, defaultVal = true): boolean {
  if (typeof val === 'boolean') return val;
  if (val === 'true' || val === 1) return true;
  if (val === 'false' || val === 0) return false;
  return defaultVal;
}

function normalizeLossKind(val: unknown): LossKind {
  const raw = cleanString(val)?.toLowerCase() ?? '';
  if (raw === 'definitive' || raw === 'definitiva' || raw === 'perda_definitiva') {
    return LossKind.DEFINITIVE;
  }
  return LossKind.RECYCLABLE;
}

function normalizeExpenseKind(val: unknown): ExpenseKind {
  const raw = cleanString(val)?.toLowerCase() ?? '';
  if (raw === 'investment' || raw === 'investimento') {
    return ExpenseKind.INVESTMENT;
  }
  return ExpenseKind.OPERATIONAL;
}

function allocateUuid(rawId: unknown, usedIds: Set<string>): string {
  const str = cleanString(rawId);
  if (str && UUID_REGEX.test(str) && !usedIds.has(str.toLowerCase())) {
    usedIds.add(str.toLowerCase());
    return str;
  }
  const generated = randomUUID();
  usedIds.add(generated.toLowerCase());
  return generated;
}

function requirePositive(value: number, label: string): number {
  if (!(value > 0)) {
    throw new DomainException(
      HttpStatus.BAD_REQUEST,
      'INVALID_BACKUP_PAYLOAD',
      `${label} must be greater than zero.`,
    );
  }
  return value;
}

function requireNonNegative(value: number, label: string): number {
  if (value < 0) {
    throw new DomainException(
      HttpStatus.BAD_REQUEST,
      'INVALID_BACKUP_PAYLOAD',
      `${label} cannot be negative.`,
    );
  }
  return value;
}

export function normalizeBackupPayload(raw: unknown): NormalizedBackupPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new DomainException(
      HttpStatus.BAD_REQUEST,
      'INVALID_BACKUP_PAYLOAD',
      'Backup payload must be a JSON object.',
    );
  }

  const root = asRecord(raw);
  const todayStr = new Date().toISOString().slice(0, 10);

  const usedMaterialIds = new Set<string>();
  const materialIdMap = new Map<string, string>();
  const materials: NormalizedMaterial[] = [];

  for (const item of asArray(root.materials)) {
    const name = cleanString(item.name);
    if (!name) continue;
    const oldId = cleanString(item.id);
    const id = allocateUuid(oldId, usedMaterialIds);
    if (oldId) {
      materialIdMap.set(oldId, id);
    }
    materialIdMap.set(id, id);

    materials.push({
      id,
      name,
      category: cleanString(item.category ?? item.cat),
      unit: cleanString(item.unit) ?? 'kg',
      minStock: round3(Math.max(0, toNum(item.minStock ?? item.min))),
      supplier: cleanString(item.supplier),
    });
  }

  const resolveMaterialId = (rawMaterialId: unknown, section: string): string => {
    const key = cleanString(rawMaterialId);
    if (!key) {
      throw new DomainException(
        HttpStatus.BAD_REQUEST,
        'INVALID_BACKUP_REFERENCE',
        `Missing material reference in ${section}.`,
      );
    }
    const mapped = materialIdMap.get(key);
    if (!mapped) {
      throw new DomainException(
        HttpStatus.BAD_REQUEST,
        'INVALID_BACKUP_REFERENCE',
        `Unknown material reference '${key}' in ${section}.`,
      );
    }
    return mapped;
  };

  const usedEntryIds = new Set<string>();
  const entries: NormalizedMaterialEntry[] = asArray(root.entries).map((item, idx) => {
    const isPaid = normalizeBoolean(item.isPaid ?? item.paid, true);
    const quantity = requirePositive(round3(toNum(item.quantity ?? item.qty)), `entries[${idx}].quantity`);
    const unitCost = requireNonNegative(
      Math.round((toNum(item.unitCost ?? item.unit) + Number.EPSILON) * 10000) / 10000,
      `entries[${idx}].unitCost`,
    );
    const extraCost = requireNonNegative(round2(toNum(item.extraCost ?? item.extra)), `entries[${idx}].extraCost`);
    return {
      id: allocateUuid(item.id, usedEntryIds),
      date: normalizeDate(item.date, todayStr),
      materialId: resolveMaterialId(item.materialId ?? item.mid, 'entries'),
      quantity,
      unitCost,
      extraCost,
      supplier: cleanString(item.supplier),
      isPaid,
      dueDate: isPaid ? null : normalizeOptionalDate(item.dueDate ?? item.due),
    };
  });

  const usedConsumptionIds = new Set<string>();
  const consumptions: NormalizedMaterialConsumption[] = asArray(root.consumptions).map((item, idx) => ({
    id: allocateUuid(item.id, usedConsumptionIds),
    date: normalizeDate(item.date, todayStr),
    materialId: resolveMaterialId(item.materialId ?? item.mid, 'consumptions'),
    quantity: requirePositive(round3(toNum(item.quantity ?? item.qty)), `consumptions[${idx}].quantity`),
    area: cleanString(item.area) ?? 'Production',
    totalCost: requireNonNegative(round2(toNum(item.totalCost ?? item.cost)), `consumptions[${idx}].totalCost`),
  }));

  const usedLossIds = new Set<string>();
  const losses: NormalizedMaterialLoss[] = asArray(root.losses).map((item, idx) => ({
    id: allocateUuid(item.id, usedLossIds),
    date: normalizeDate(item.date, todayStr),
    materialId: resolveMaterialId(item.materialId ?? item.mid, 'losses'),
    quantity: requirePositive(round3(toNum(item.quantity ?? item.qty)), `losses[${idx}].quantity`),
    area: cleanString(item.area) ?? 'Production',
    kind: normalizeLossKind(item.kind),
    reason: cleanString(item.reason) ?? 'Unspecified',
    totalCost: requireNonNegative(round2(toNum(item.totalCost ?? item.cost)), `losses[${idx}].totalCost`),
  }));

  const usedProductIds = new Set<string>();
  const productIdMap = new Map<string, string>();
  const productNameMap = new Map<string, string>();
  const products: NormalizedProduct[] = [];

  for (const item of asArray(root.products)) {
    const name = cleanString(item.name);
    if (!name) continue;
    const lowerName = name.toLowerCase();
    if (productNameMap.has(lowerName)) {
      const existingId = productNameMap.get(lowerName)!;
      const oldId = cleanString(item.id);
      if (oldId) productIdMap.set(oldId, existingId);
      continue;
    }

    const oldId = cleanString(item.id);
    const id = allocateUuid(oldId, usedProductIds);
    if (oldId) productIdMap.set(oldId, id);
    productIdMap.set(id, id);
    productNameMap.set(lowerName, id);

    const rawGoal = item.defaultGoal ?? item.goal;
    const defaultGoal =
      rawGoal !== undefined && rawGoal !== null && rawGoal !== ''
        ? round3(toNum(rawGoal))
        : null;

    products.push({
      id,
      name,
      unit: cleanString(item.unit) ?? 'pct',
      defaultGoal,
    });
  }

  const resolveProductId = (rawProductId: unknown, productName: string): string | null => {
    const idKey = cleanString(rawProductId);
    if (idKey && productIdMap.has(idKey)) {
      return productIdMap.get(idKey)!;
    }
    return productNameMap.get(productName.toLowerCase()) ?? null;
  };

  const usedProductionIds = new Set<string>();
  const productions: NormalizedProduction[] = asArray(root.productions).map((item, idx) => {
    const productName = cleanString(item.productName ?? item.product) ?? 'Unspecified';
    const rawGoal = item.goal;
    const goal =
      rawGoal !== undefined && rawGoal !== null && rawGoal !== ''
        ? requireNonNegative(round3(toNum(rawGoal)), `productions[${idx}].goal`)
        : null;

    return {
      id: allocateUuid(item.id, usedProductionIds),
      date: normalizeDate(item.date, todayStr),
      line: cleanString(item.line) ?? 'Line 1',
      productId: resolveProductId(item.productId, productName),
      productName,
      unit: cleanString(item.unit) ?? 'pct',
      area: cleanString(item.area) ?? 'Production',
      quantity: requirePositive(round3(toNum(item.quantity ?? item.qty)), `productions[${idx}].quantity`),
      goal,
      notes: cleanString(item.notes ?? item.note),
    };
  });

  const usedSaleIds = new Set<string>();
  const sales: NormalizedSale[] = asArray(root.sales).map((item, idx) => {
    const productName = cleanString(item.productName ?? item.product) ?? 'Unspecified';
    const isPaid = normalizeBoolean(item.isPaid ?? item.paid, true);
    const quantity = requirePositive(round3(toNum(item.quantity ?? item.qty)), `sales[${idx}].quantity`);
    const unitPrice = requireNonNegative(
      Math.round((toNum(item.unitPrice) + Number.EPSILON) * 10000) / 10000,
      `sales[${idx}].unitPrice`,
    );
    const discount = requireNonNegative(round2(toNum(item.discount)), `sales[${idx}].discount`);
    if (discount > round2(quantity * unitPrice)) {
      throw new DomainException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'DISCOUNT_EXCEEDS_GROSS_TOTAL',
        `Discount cannot exceed gross sale value in sales[${idx}].`,
      );
    }

    return {
      id: allocateUuid(item.id, usedSaleIds),
      date: normalizeDate(item.date, todayStr),
      productId: resolveProductId(item.productId, productName),
      productName,
      unit: cleanString(item.unit) ?? 'pct',
      quantity,
      unitPrice,
      discount,
      customer: cleanString(item.customer),
      isPaid,
      dueDate: isPaid ? null : normalizeOptionalDate(item.dueDate ?? item.due),
      notes: cleanString(item.notes ?? item.note),
    };
  });

  const usedExpenseIds = new Set<string>();
  const expenses: NormalizedExpense[] = asArray(root.expenses).map((item, idx) => {
    const isPaid = normalizeBoolean(item.isPaid ?? item.paid, true);
    return {
      id: allocateUuid(item.id, usedExpenseIds),
      date: normalizeDate(item.date, todayStr),
      kind: normalizeExpenseKind(item.kind),
      category: cleanString(item.category ?? item.cat) ?? 'Other',
      description: cleanString(item.description ?? item.desc) ?? 'Expense',
      amount: requirePositive(round2(toNum(item.amount ?? item.val)), `expenses[${idx}].amount`),
      isPaid,
      dueDate: isPaid ? null : normalizeOptionalDate(item.dueDate ?? item.due),
    };
  });

  const usedCreditIds = new Set<string>();
  const partnerCredits: NormalizedPartnerCredit[] = asArray(root.partnerCredits).map((item, idx) => ({
    id: allocateUuid(item.id, usedCreditIds),
    date: normalizeDate(item.date, todayStr),
    partnerName: cleanString(item.partnerName ?? item.partner) ?? 'Partner',
    description: cleanString(item.description ?? item.desc) ?? 'Partner credit',
    amount: requirePositive(round2(toNum(item.amount ?? item.val)), `partnerCredits[${idx}].amount`),
  }));

  return {
    materials,
    entries,
    consumptions,
    losses,
    products,
    productions,
    sales,
    expenses,
    partnerCredits,
  };
}
