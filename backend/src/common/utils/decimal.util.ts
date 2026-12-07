import { HttpStatus } from '@nestjs/common';
import { DomainException } from '../exceptions/domain.exception';

const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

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

  const trimmed = dateStr.trim();
  const match = ISO_DATE_ONLY_REGEX.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() + 1 !== month ||
      parsed.getUTCDate() !== day
    ) {
      throw new DomainException(
        HttpStatus.BAD_REQUEST,
        'INVALID_DATE',
        `Invalid calendar date: ${dateStr}`,
      );
    }
    return parsed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new DomainException(
      HttpStatus.BAD_REQUEST,
      'INVALID_DATE',
      `Invalid date: ${dateStr}`,
    );
  }
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()),
  );
}

export function formatIsoDate(date?: Date | null): string | null {
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}
