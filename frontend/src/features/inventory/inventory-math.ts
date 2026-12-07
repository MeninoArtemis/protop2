export interface EntryPreview {
  total: number;
  effectiveUnitCost: number;
}

export interface ConsumptionPreview {
  availableStock: number;
  estimatedCost: number;
  remainingStock: number;
}

export interface LossPreview {
  availableStock: number;
  estimatedCost: number;
}

function safeNumber(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function calcEntryPreview(
  qty: number,
  unitCost: number,
  extraCost = 0,
): EntryPreview {
  const safeQty = safeNumber(qty);
  const safeUnitCost = safeNumber(unitCost);
  const safeExtraCost = safeNumber(extraCost);
  const total = safeQty * safeUnitCost + safeExtraCost;
  const effectiveUnitCost = safeQty > 0 ? total / safeQty : 0;

  return { total, effectiveUnitCost };
}

export function calcConsumptionPreview(
  qty: number,
  currentStock: number,
  avgCost: number,
  editingSameMaterialQty = 0,
): ConsumptionPreview {
  const safeQty = safeNumber(qty);
  const safeCurrentStock = safeNumber(currentStock);
  const safeAvgCost = safeNumber(avgCost);
  const safeEditingQty = safeNumber(editingSameMaterialQty);

  const availableStock = round3(safeCurrentStock + safeEditingQty);
  const estimatedCost = safeQty * safeAvgCost;
  const remainingStock = round3(availableStock - safeQty);

  return { availableStock, estimatedCost, remainingStock };
}

export function calcLossPreview(
  qty: number,
  currentStock: number,
  avgCost: number,
  editingSameMaterialQty = 0,
): LossPreview {
  const safeQty = safeNumber(qty);
  const safeCurrentStock = safeNumber(currentStock);
  const safeAvgCost = safeNumber(avgCost);
  const safeEditingQty = safeNumber(editingSameMaterialQty);

  const availableStock = round3(safeCurrentStock + safeEditingQty);
  const estimatedCost = safeQty * safeAvgCost;

  return { availableStock, estimatedCost };
}
