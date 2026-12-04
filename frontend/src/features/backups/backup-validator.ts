export const MAX_BACKUP_FILE_BYTES = 25 * 1024 * 1024;
export const LEGACY_LOCAL_STORAGE_KEY = 'fabrica-gastos-v1';

const BACKUP_SECTIONS = [
  ['materials', 'materiais'],
  ['entries', 'compras'],
  ['consumptions', 'consumos'],
  ['losses', 'perdas'],
  ['products', 'produtos'],
  ['productions', 'produções'],
  ['sales', 'vendas'],
  ['expenses', 'despesas'],
  ['partnerCredits', 'créditos de sócio'],
] as const;

type BackupSectionKey = (typeof BACKUP_SECTIONS)[number][0];

export interface BackupValidationResult {
  valid: boolean;
  totalRecords: number;
  sectionSummaries: string[];
  previewText: string;
  errors: string[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function getStringId(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value : '';
}

export function validateBackupJson(
  parsed: unknown,
  filename: string,
): BackupValidationResult {
  if (!isPlainObject(parsed)) {
    const error = 'O arquivo precisa conter um objeto JSON.';
    return {
      valid: false,
      totalRecords: 0,
      sectionSummaries: [],
      previewText: `Prévia do backup: ${filename}`,
      errors: [error],
    };
  }

  for (const [key] of BACKUP_SECTIONS) {
    if (parsed[key] !== undefined && !Array.isArray(parsed[key])) {
      const error = `A seção "${key}" deve ser uma lista.`;
      return {
        valid: false,
        totalRecords: 0,
        sectionSummaries: [],
        previewText: `Prévia do backup: ${filename}`,
        errors: [error],
      };
    }
  }

  const rawMaterials = Array.isArray(parsed.materials) ? parsed.materials : [];
  const materialIds = new Set<string>();
  for (const item of rawMaterials) {
    if (isPlainObject(item)) {
      const id = getStringId(item.id);
      if (id) {
        materialIds.add(id);
      }
    }
  }

  const validateRow: Record<
    BackupSectionKey,
    (row: Record<string, unknown>) => string
  > = {
    materials: (row) =>
      typeof row.name === 'string' && row.name.trim()
        ? ''
        : 'nome do material ausente',
    entries: (row) => {
      const matId = getStringId(row.materialId ?? row.mid);
      if (!materialIds.has(matId)) {
        return 'referência de material não encontrada';
      }
      const qty = Number(row.quantity ?? row.qty) || 0;
      if (!(qty > 0)) {
        return 'quantidade inválida';
      }
      const unitCost = Number(row.unitCost ?? row.unit);
      if (!Number.isFinite(unitCost) || unitCost < 0) {
        return 'custo unitário inválido';
      }
      return '';
    },
    consumptions: (row) => {
      const matId = getStringId(row.materialId ?? row.mid);
      if (!materialIds.has(matId)) {
        return 'referência de material não encontrada';
      }
      const qty = Number(row.quantity ?? row.qty) || 0;
      if (!(qty > 0)) {
        return 'quantidade inválida';
      }
      return '';
    },
    losses: (row) => {
      const matId = getStringId(row.materialId ?? row.mid);
      if (!materialIds.has(matId)) {
        return 'referência de material não encontrada';
      }
      const qty = Number(row.quantity ?? row.qty) || 0;
      if (!(qty > 0)) {
        return 'quantidade inválida';
      }
      return '';
    },
    products: (row) =>
      typeof row.name === 'string' && row.name.trim()
        ? ''
        : 'nome do produto ausente',
    productions: () => '',
    sales: () => '',
    expenses: () => '',
    partnerCredits: () => '',
  };

  const errors: string[] = [];
  let totalRecords = 0;

  const sectionSummaries = BACKUP_SECTIONS.map(([key, label]) => {
    const items = Array.isArray(parsed[key]) ? parsed[key] : [];
    totalRecords += items.length;

    let invalidCount = 0;
    items.forEach((item, index) => {
      if (!isPlainObject(item)) {
        errors.push(`${label}, linha ${index + 1}: registro não é um objeto`);
        invalidCount += 1;
        return;
      }
      const issue = validateRow[key](item);
      if (issue) {
        errors.push(`${label}, linha ${index + 1}: ${issue}`);
        invalidCount += 1;
      }
    });

    const validCount = items.length - invalidCount;
    return `${label}: ${validCount} válidos${invalidCount ? ` · ${invalidCount} com erro` : ''}`;
  });

  const stockByMaterial = new Map<string, { name: string; quantity: number }>();
  for (const item of rawMaterials) {
    if (isPlainObject(item)) {
      const id = getStringId(item.id);
      if (id) {
        const name =
          typeof item.name === 'string' && item.name.trim() ? item.name : id;
        stockByMaterial.set(id, { name, quantity: 0 });
      }
    }
  }

  const movementSections: ReadonlyArray<readonly [BackupSectionKey, 1 | -1]> = [
    ['entries', 1],
    ['consumptions', -1],
    ['losses', -1],
  ];

  for (const [key, direction] of movementSections) {
    const items = Array.isArray(parsed[key]) ? parsed[key] : [];
    for (const item of items) {
      if (!isPlainObject(item)) {
        continue;
      }
      const matId = getStringId(item.materialId ?? item.mid);
      const stock = stockByMaterial.get(matId);
      if (stock) {
        stock.quantity += direction * (Number(item.quantity ?? item.qty) || 0);
      }
    }
  }

  for (const stock of stockByMaterial.values()) {
    const rounded = Math.round(stock.quantity * 1000) / 1000;
    if (rounded < 0) {
      errors.push(
        `Estoque de ${stock.name}: o backup resultaria em ${rounded} unidades.`,
      );
    }
  }

  const rawSales = Array.isArray(parsed.sales) ? parsed.sales : [];
  rawSales.forEach((sale, index) => {
    if (!isPlainObject(sale)) {
      return;
    }
    if (sale.unitPrice === undefined || sale.unitPrice === null) {
      return;
    }
    const quantity = Number(sale.quantity ?? sale.qty) || 0;
    const unitPrice = Number(sale.unitPrice) || 0;
    const discount = Number(sale.discount) || 0;
    if (discount > quantity * unitPrice) {
      errors.push(
        `Vendas, linha ${index + 1}: desconto maior que o total da venda.`,
      );
    }
  });

  const previewText = `Prévia do backup: ${filename}\n${sectionSummaries.join('\n')}\nTotal de registros: ${totalRecords}`;

  return {
    valid: errors.length === 0,
    totalRecords,
    sectionSummaries,
    previewText,
    errors,
  };
}
