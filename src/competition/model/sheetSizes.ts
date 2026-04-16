// ANSI / Architectural paper-space sheet sizes for the CADAM TSA-CAD
// Architecture competition mode. All dimensions are in inches. The
// generators produce SVGs sized to `width x height` inches using px-as-inch
// implicitly; when dumped to PDF the exporter scales back to physical
// inches. Pure static data — no side effects.

export type SheetSizeId =
  | 'ANSI-A' // Letter 8.5 x 11
  | 'ANSI-B' // Tabloid 11 x 17
  | 'ANSI-C' // 17 x 22
  | 'ANSI-D' // 22 x 34
  | 'ANSI-E' // 34 x 44
  | 'ARCH-A' // 9 x 12
  | 'ARCH-B' // 12 x 18
  | 'ARCH-C' // 18 x 24
  | 'ARCH-D' // 24 x 36 — default for TSA competition plans
  | 'ARCH-E'; // 36 x 48

export interface SheetSize {
  id: SheetSizeId;
  label: string;
  widthIn: number;
  heightIn: number;
}

export const SHEET_SIZES: Record<SheetSizeId, SheetSize> = {
  'ANSI-A': {
    id: 'ANSI-A',
    label: 'ANSI A (8.5×11)',
    widthIn: 11,
    heightIn: 8.5,
  },
  'ANSI-B': {
    id: 'ANSI-B',
    label: 'ANSI B (11×17)',
    widthIn: 17,
    heightIn: 11,
  },
  'ANSI-C': {
    id: 'ANSI-C',
    label: 'ANSI C (17×22)',
    widthIn: 22,
    heightIn: 17,
  },
  'ANSI-D': {
    id: 'ANSI-D',
    label: 'ANSI D (22×34)',
    widthIn: 34,
    heightIn: 22,
  },
  'ANSI-E': {
    id: 'ANSI-E',
    label: 'ANSI E (34×44)',
    widthIn: 44,
    heightIn: 34,
  },
  'ARCH-A': { id: 'ARCH-A', label: 'ARCH A (9×12)', widthIn: 12, heightIn: 9 },
  'ARCH-B': {
    id: 'ARCH-B',
    label: 'ARCH B (12×18)',
    widthIn: 18,
    heightIn: 12,
  },
  'ARCH-C': {
    id: 'ARCH-C',
    label: 'ARCH C (18×24)',
    widthIn: 24,
    heightIn: 18,
  },
  'ARCH-D': {
    id: 'ARCH-D',
    label: 'ARCH D (24×36)',
    widthIn: 36,
    heightIn: 24,
  },
  'ARCH-E': {
    id: 'ARCH-E',
    label: 'ARCH E (36×48)',
    widthIn: 48,
    heightIn: 36,
  },
};

export const DEFAULT_SHEET_SIZE: SheetSizeId = 'ARCH-D';

// Architectural scale strings shown in title block + scale bar.
export const ARCH_SCALES = [
  { id: '1/16"=1\'', label: '1/16" = 1\'-0"', ratio: 1 / 192 },
  { id: '1/8"=1\'', label: '1/8" = 1\'-0"', ratio: 1 / 96 },
  { id: '3/32"=1\'', label: '3/32" = 1\'-0"', ratio: 3 / 384 },
  { id: '1/4"=1\'', label: '1/4" = 1\'-0"', ratio: 1 / 48 },
  { id: '3/8"=1\'', label: '3/8" = 1\'-0"', ratio: 3 / 96 },
  { id: '1/2"=1\'', label: '1/2" = 1\'-0"', ratio: 1 / 24 },
  { id: '3/4"=1\'', label: '3/4" = 1\'-0"', ratio: 3 / 48 },
  { id: '1"=1\'', label: '1" = 1\'-0"', ratio: 1 / 12 },
  { id: '1-1/2"=1\'', label: '1 1/2" = 1\'-0"', ratio: 1.5 / 12 },
  { id: '3"=1\'', label: '3" = 1\'-0"', ratio: 3 / 12 },
] as const;

export type ArchScale = (typeof ARCH_SCALES)[number];
