// CompetitionDocument — the single source of truth for the offline
// TSA CAD Architecture mode. Everything needed to regenerate the full
// 9-sheet drawing set is in here. Serializable to JSON (no class
// instances, no functions), so the whole doc can be checkpointed to
// IndexedDB or exported for the "safety net" restore button.

import type { SheetSizeId } from './sheetSizes';
import type { LayerState } from './layers';
import type {
  RoomDef,
  SectionCutDef,
  TitleBlockDef,
  MEPSymbolDef,
} from '../generators/floorPlanGenerator';
import type {
  Facade,
  RoofType,
  Siding,
  ElevationOpening,
} from '../generators/elevationGenerator';
import type { SitePlanParams } from '../generators/sitePlanGenerator';
import type { FoundationPlanParams } from '../generators/foundationPlanGenerator';
import type {
  SectionDirection,
  SectionRoom,
  SectionOpening,
  SectionStory,
  SectionRoofFraming,
} from '../generators/sectionGenerator';
import type { DetailKind, DetailLayer } from '../generators/detailGenerator';

// Identity / title block info shared across every sheet.
export interface DocumentMeta {
  projectName: string;
  studentId: string; // TSA rule E — NEVER a name
  date: string;
  drawnBy: string;
  sheetSize: SheetSizeId;
}

export interface FloorPlanSheet {
  kind: 'plan';
  sheet: string; // "A-103"
  rooms: RoomDef[];
  sectionCuts?: SectionCutDef[];
  mepSymbols?: MEPSymbolDef[];
  showSqFt: boolean;
  showSymbolLegend: boolean;
  wallThickness: number; // ft
  scale: string;
  titleBlock: TitleBlockDef;
}

export interface ElevationSheet {
  kind: 'elevation';
  sheet: string; // "A-201"
  facade: Facade;
  buildingWidth: number;
  stories: Array<{ height: number }>;
  roof: {
    type: RoofType;
    overhang?: number;
    pitchRiseOver12?: number;
    showGableEnd?: boolean;
  };
  siding: Siding;
  openings: ElevationOpening[];
  title: string;
  scale: string;
  titleBlock: TitleBlockDef;
}

export interface SectionSheet {
  kind: 'section';
  sheet: string; // "A-301"
  direction: SectionDirection;
  buildingWidth: number;
  stories: SectionStory[];
  roofFraming: SectionRoofFraming;
  rooms: SectionRoom[];
  openings: SectionOpening[];
  title: string;
  scale: string;
  titleBlock: TitleBlockDef;
}

export interface SitePlanSheet {
  kind: 'site';
  sheet: string; // "A-101"
  params: SitePlanParams;
}

export interface FoundationPlanSheet {
  kind: 'foundation';
  sheet: string; // "A-102"
  params: FoundationPlanParams;
}

export interface DetailSheet {
  kind: 'detail';
  sheet: string; // "A-401"
  title: string;
  detailKind: DetailKind;
  detailNumber: string;
  referenceSheet: string;
  layers: DetailLayer[];
  scale: string;
  titleBlock: TitleBlockDef;
}

export type Sheet =
  | SitePlanSheet
  | FoundationPlanSheet
  | FloorPlanSheet
  | ElevationSheet
  | SectionSheet
  | DetailSheet;

export interface CompetitionDocument {
  version: 1;
  createdAt: string;
  updatedAt: string;
  meta: DocumentMeta;
  layers: LayerState[];
  sheets: Sheet[];
}

export const DOCUMENT_SCHEMA_VERSION = 1 as const;
