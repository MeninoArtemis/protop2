export function toNum(val: unknown): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const parsed = Number(String(val));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function round3(val: number): number {
  return Math.round((val + Number.EPSILON) * 1000) / 1000;
}

export function parseIsoDate(dateStr?: string | null): Date {
  if (!dateStr) {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function formatIsoDate(date?: Date | null): string | null {
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}
