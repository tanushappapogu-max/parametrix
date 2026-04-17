// SheetRegistry.ts — defines the 7 required TSA CAD Architecture sheets.
//
// Each entry carries: id, name, size, and a reference to the generator
// function used by CompetitionContext to render the SVG.
//
// The "generator" field is typed as a generic function signature so this
// module stays dependency-free (the actual generators are heavy and
// imported separately by CompetitionContext).

import type { SheetSizeId } from '../model/sheetSizes';

export type SheetGeneratorFn = (params: unknown) => string;

export interface SheetRegistryEntry {
  id: string; // e.g. "A-101"
  name: string; // human-readable sheet name
  size: SheetSizeId; // paper size — always ARCH-D for TSA
  kind: string; // matches the Sheet discriminant in document.ts
  description: string; // brief rubric note
  generator: SheetGeneratorFn | null; // null = placeholder (not yet generated)
}

/** The 7 required TSA CAD Architecture competition sheets. */
export const SHEET_REGISTRY: SheetRegistryEntry[] = [
  {
    id: 'A-101',
    name: 'Site Plan',
    size: 'ARCH-D',
    kind: 'site',
    description:
      'Lot layout, property lines, setbacks, driveway, landscaping, north arrow.',
    generator: null,
  },
  {
    id: 'A-102',
    name: 'Foundation Plan',
    size: 'ARCH-D',
    kind: 'foundation',
    description:
      'Foundation footprint, footing widths, pier locations, beam layout.',
    generator: null,
  },
  {
    id: 'A-103',
    name: 'Floor Plan',
    size: 'ARCH-D',
    kind: 'plan',
    description:
      'Room layout, wall poché, door swings, window symbols, MEP symbols, dimensions.',
    generator: null,
  },
  {
    id: 'A-201',
    name: 'Elevations',
    size: 'ARCH-D',
    kind: 'elevation',
    description:
      'N/S/E/W exterior façades with openings, roofline, siding, dimensions.',
    generator: null,
  },
  {
    id: 'A-301',
    name: 'Building Section',
    size: 'ARCH-D',
    kind: 'section',
    description:
      'Longitudinal or transverse cut showing floor-to-ceiling heights, roof framing, footings.',
    generator: null,
  },
  {
    id: 'A-401',
    name: 'Construction Detail',
    size: 'ARCH-D',
    kind: 'detail',
    description:
      'Large-scale detail (wall section, eave, footing, window head/sill) at 1"=1′-0″ or larger.',
    generator: null,
  },
  {
    id: 'A-501',
    name: 'Schedules',
    size: 'ARCH-D',
    kind: 'detail',
    description: 'Door schedule, window schedule, and finish schedule.',
    generator: null,
  },
];

/** Look up a registry entry by sheet ID. Returns undefined if not found. */
export function getSheetEntry(id: string): SheetRegistryEntry | undefined {
  return SHEET_REGISTRY.find((e) => e.id === id);
}

/** Returns true if every required sheet has been assigned a generator. */
export function isSetComplete(assignedIds: string[]): boolean {
  return SHEET_REGISTRY.every((e) => assignedIds.includes(e.id));
}
