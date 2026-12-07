export const MATERIAL_UNITS = [
  'kg',
  'g',
  't',
  'L',
  'mL',
  'un',
  'pct',
  'cx',
  'fardo',
  'rolo',
  'bobina',
  'saco',
  'm',
] as const;

export type MaterialUnit = (typeof MATERIAL_UNITS)[number];
