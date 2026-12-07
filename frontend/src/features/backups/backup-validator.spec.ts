import { describe, expect, it } from 'vitest';
import {
  MAX_BACKUP_FILE_BYTES,
  validateBackupJson,
} from './backup-validator';

describe('validateBackupJson', () => {
  it('accepts legacy v1 banco-fabrica.json shape (mid, qty, unit, val) and builds preview', () => {
    const legacy = {
      materials: [{ id: 'm1', name: 'PP Virgem', unit: 'kg', min: 10 }],
      entries: [
        {
          id: 'e1',
          date: '2026-12-01',
          mid: 'm1',
          qty: 100,
          unit: 8.5,
          extra: 50,
          paid: true,
        },
      ],
      consumptions: [
        { id: 'c1', date: '2026-12-02', mid: 'm1', qty: 40, area: 'Extrusão' },
      ],
      losses: [
        {
          id: 'l1',
          date: '2026-12-02',
          mid: 'm1',
          qty: 10,
          area: 'Extrusão',
          kind: 'reaproveitavel',
          reason: 'Setup',
        },
      ],
      products: [{ id: 'p1', name: 'Bobina 30cm', unit: 'kg', goal: 100 }],
      productions: [
        {
          id: 'pr1',
          date: '2026-12-02',
          line: 'Linha 1',
          product: 'Bobina 30cm',
          qty: 80,
          goal: 100,
        },
      ],
      sales: [
        {
          id: 's1',
          date: '2026-12-03',
          product: 'Bobina 30cm',
          qty: 50,
          unitPrice: 20,
          discount: 100,
          paid: true,
        },
      ],
      expenses: [
        {
          id: 'x1',
          date: '2026-12-01',
          kind: 'operacional',
          cat: 'Energia (Fábrica)',
          desc: 'Conta luz',
          val: 1200,
          paid: true,
        },
      ],
      partnerCredits: [
        {
          id: 'cr1',
          date: '2026-12-01',
          partner: 'João',
          desc: 'Aporte inicial',
          val: 5000,
        },
      ],
    };

    const result = validateBackupJson(legacy, 'banco-fabrica.json');

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.totalRecords).toBe(9);
    expect(result.previewText).toContain('Prévia do backup: banco-fabrica.json');
    expect(result.previewText).toContain('materiais: 1 válidos');
    expect(result.previewText).toContain('Total de registros: 9');
  });

  it('rejects missing material reference in entries, consumptions, or losses', () => {
    const payload = {
      materials: [{ id: 'm1', name: 'PP Virgem' }],
      entries: [
        { id: 'e1', materialId: 'm-missing', quantity: 10, unitCost: 5 },
      ],
      consumptions: [{ id: 'c1', mid: 'm-unknown', qty: 5 }],
      losses: [{ id: 'l1', materialId: 'm-unknown', quantity: 2 }],
    };

    const result = validateBackupJson(payload, 'bad-ref.json');

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('referência de material não encontrada'),
      ]),
    );
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects backup that results in negative material stock', () => {
    const payload = {
      materials: [{ id: 'm1', name: 'PEAD' }],
      entries: [{ id: 'e1', materialId: 'm1', quantity: 10, unitCost: 5 }],
      consumptions: [{ id: 'c1', materialId: 'm1', quantity: 8 }],
      losses: [{ id: 'l1', materialId: 'm1', quantity: 5 }],
    };

    const result = validateBackupJson(payload, 'neg-stock.json');

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Estoque de PEAD: o backup resultaria em -3 unidades.'),
      ]),
    );
  });

  it('rejects sale when discount exceeds gross sale amount (quantity * unitPrice)', () => {
    const payload = {
      sales: [
        {
          id: 's1',
          productName: 'Bobina',
          quantity: 10,
          unitPrice: 15,
          discount: 151,
        },
      ],
    };

    const result = validateBackupJson(payload, 'bad-discount.json');

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining(
          'Vendas, linha 1: desconto maior que o total da venda.',
        ),
      ]),
    );
  });

  it('rejects non-object root and non-array sections and exports 25 MB limit constant', () => {
    expect(MAX_BACKUP_FILE_BYTES).toBe(25 * 1024 * 1024);

    const arrayRoot = validateBackupJson([], 'array.json');
    expect(arrayRoot.valid).toBe(false);
    expect(arrayRoot.errors[0]).toContain('objeto JSON');

    const badSection = validateBackupJson(
      { materials: 'not-an-array' },
      'bad-section.json',
    );
    expect(badSection.valid).toBe(false);
    expect(badSection.errors[0]).toContain('A seção "materials" deve ser uma lista.');
  });
});
