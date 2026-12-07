import { normalizeBackupPayload } from './legacy-import.mapper';

describe('normalizeBackupPayload', () => {
  it('converts legacy v1 prototype JSON (cat, mid, paid, kind portuguese, partnerCredits.val) into normalized English v2 payload', () => {
    const legacy = {
      materials: [
        {
          id: 'm1',
          name: 'PEBD',
          cat: 'Matéria-prima',
          unit: 'kg',
          min: 50,
          supplier: 'Fornecedor A',
        },
      ],
      entries: [
        {
          id: 'e1',
          date: '2026-11-30',
          mid: 'm1',
          qty: 100,
          unit: 4.5,
          extra: 20,
          supplier: 'Fornecedor A',
          paid: false,
          due: '2026-12-10',
        },
      ],
      consumptions: [
        {
          id: 'c1',
          date: '2026-11-30',
          mid: 'm1',
          qty: 20,
          area: 'Extrusão 01',
          cost: 94,
        },
      ],
      losses: [
        {
          id: 'l1',
          date: '2026-11-30',
          mid: 'm1',
          qty: 5,
          area: 'Corte',
          kind: 'reaproveitavel',
          reason: 'Aparas',
          cost: 23.5,
        },
      ],
      products: [{ id: 'p1', name: 'Sacola 40x50', unit: 'pct', goal: 150 }],
      productions: [
        {
          id: 'pr1',
          date: '2026-11-30',
          line: 'Linha 1',
          product: 'Sacola 40x50',
          unit: 'pct',
          area: 'Corte',
          qty: 160,
          goal: 150,
          note: 'OK',
        },
      ],
      sales: [
        {
          id: 's1',
          date: '2026-11-30',
          product: 'Sacola 40x50',
          unit: 'pct',
          qty: 80,
          unitPrice: 15,
          discount: 0,
          customer: 'Mercado X',
          paid: true,
          due: '',
        },
      ],
      expenses: [
        {
          id: 'x1',
          date: '2026-11-30',
          kind: 'investimento',
          cat: 'Máquinas',
          desc: 'Troca de motor',
          val: 1200,
          paid: true,
          due: '',
        },
      ],
      partnerCredits: [
        {
          id: 'cr1',
          date: '2026-11-30',
          partner: 'Sócio 1',
          desc: 'Aporte inicial',
          val: 5000,
        },
      ],
    };

    const normalized = normalizeBackupPayload(legacy);
    expect(normalized.materials[0].minStock).toBe(50);
    expect(normalized.losses[0].kind).toBe('RECYCLABLE');
    expect(normalized.expenses[0].kind).toBe('INVESTMENT');
    expect(normalized.partnerCredits[0].amount).toBe(5000);
    // Maps non-UUID legacy material ID 'm1' consistently to a deterministic/generated UUID across entries, consumptions, and losses
    expect(normalized.entries[0].materialId).toBe(normalized.materials[0].id);
    expect(normalized.consumptions[0].materialId).toBe(normalized.materials[0].id);
    expect(normalized.losses[0].materialId).toBe(normalized.materials[0].id);
    // Links productions and sales to normalized product UUID by product name
    expect(normalized.productions[0].productId).toBe(normalized.products[0].id);
    expect(normalized.sales[0].productId).toBe(normalized.products[0].id);
  });

  it('preserves valid UUIDs and English v2 fields without data loss', () => {
    const matUuid = '11111111-1111-4111-8111-111111111111';
    const prodUuid = '22222222-2222-4222-8222-222222222222';
    const v2 = {
      version: '2.0',
      materials: [{ id: matUuid, name: 'HDPE', category: 'Resin', unit: 'kg', minStock: 30, supplier: 'Sup 1' }],
      entries: [
        {
          date: '2026-12-01',
          materialId: matUuid,
          quantity: 50,
          unitCost: 6,
          extraCost: 10,
          supplier: 'Sup 1',
          isPaid: true,
          dueDate: '2026-12-20',
        },
      ],
      consumptions: [],
      losses: [
        {
          date: '2026-12-01',
          materialId: matUuid,
          quantity: 2,
          area: 'Extrusion',
          kind: 'DEFINITIVE',
          reason: 'Burned resin',
          totalCost: 12.4,
        },
      ],
      products: [{ id: prodUuid, name: 'Bag 50L', unit: 'pct', defaultGoal: 200 }],
      productions: [],
      sales: [],
      expenses: [
        {
          date: '2026-12-01',
          kind: 'OPERATIONAL',
          category: 'Energy',
          description: 'Power bill',
          amount: 400,
          isPaid: false,
          dueDate: '2026-12-15',
        },
      ],
      partnerCredits: [],
    };

    const normalized = normalizeBackupPayload(v2);
    expect(normalized.materials[0].id).toBe(matUuid);
    expect(normalized.entries[0].materialId).toBe(matUuid);
    expect(normalized.entries[0].dueDate).toBeNull();
    expect(normalized.losses[0].kind).toBe('DEFINITIVE');
    expect(normalized.products[0].id).toBe(prodUuid);
    expect(normalized.expenses[0].dueDate).toBe('2026-12-15');
  });

  it('rejects negative/zero quantities, negative costs, and sales with discount exceeding gross total', () => {
    const matUuid = '11111111-1111-4111-8111-111111111111';
    expect(() =>
      normalizeBackupPayload({
        materials: [{ id: matUuid, name: 'PEBD' }],
        entries: [{ date: '2026-12-01', materialId: matUuid, quantity: -10, unitCost: 5 }],
      }),
    ).toThrow('entries[0].quantity must be greater than zero.');

    expect(() =>
      normalizeBackupPayload({
        expenses: [{ date: '2026-12-01', kind: 'OPERATIONAL', category: 'Energy', description: 'Bill', amount: 0 }],
      }),
    ).toThrow('expenses[0].amount must be greater than zero.');

    expect(() =>
      normalizeBackupPayload({
        sales: [{ date: '2026-12-01', productName: 'Bag', quantity: 10, unitPrice: 5, discount: 60 }],
      }),
    ).toThrow('Discount cannot exceed gross sale value in sales[0].');
  });
});
