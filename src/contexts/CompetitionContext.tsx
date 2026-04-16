// CompetitionContext — offline document store for TSA CAD Architecture
// Competition Mode. Holds the CompetitionDocument, persists autosaves +
// a "last known good" record to IndexedDB, and exposes render helpers
// that convert each Sheet into SVG via the pure generator functions.
//
// Pure React + browser APIs. No network, no LLM, no Supabase.

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CompetitionDocument,
  DOCUMENT_SCHEMA_VERSION,
  Sheet,
} from '@/competition/model/document';
import {
  defaultLayerStates,
  LayerId,
  LayerState,
} from '@/competition/model/layers';
import { DEFAULT_SHEET_SIZE } from '@/competition/model/sheetSizes';
import { generateFloorPlanSVG } from '@/competition/generators/floorPlanGenerator';
import { generateElevationSVG } from '@/competition/generators/elevationGenerator';
import { generateSectionSVG } from '@/competition/generators/sectionGenerator';
import { generateSitePlanSVG } from '@/competition/generators/sitePlanGenerator';
import { generateFoundationPlanSVG } from '@/competition/generators/foundationPlanGenerator';
import { generateDetailSVG } from '@/competition/generators/detailGenerator';
import {
  listCheckpoints,
  saveAutosave,
  saveCheckpoint,
  savePanic,
  loadPanic,
  loadCheckpoint,
  deleteCheckpoint,
  CheckpointRecord,
} from '@/competition/persistence/checkpointDb';

// ─── Default document ────────────────────────────────────────────────────────

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createDefaultDocument(): CompetitionDocument {
  const date = todayISO();
  const titleBlock = {
    projectName: 'TSA Residence',
    studentId: '',
    sheet: '',
    scale: '',
    date,
    drawnBy: '',
  };
  return {
    version: DOCUMENT_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    meta: {
      projectName: 'TSA Residence',
      studentId: '',
      date,
      drawnBy: '',
      sheetSize: DEFAULT_SHEET_SIZE,
    },
    layers: defaultLayerStates(),
    sheets: [
      {
        kind: 'site',
        sheet: 'A-101',
        params: {
          title: 'Site Plan',
          lotWidth: 100,
          lotDepth: 150,
          buildingWidth: 40,
          buildingDepth: 30,
          buildingOffsetX: 30,
          buildingOffsetY: 40,
          frontSetback: 25,
          rearSetback: 20,
          sideSetbackLeft: 10,
          sideSetbackRight: 10,
          driveway: { width: 12, startX: 40, endX: 50 },
          north: 'up',
          projectName: 'TSA Residence',
          sheet: 'A-101',
          scale: '1/16" = 1\'-0"',
          date,
          drawnBy: '',
        },
      },
      {
        kind: 'foundation',
        sheet: 'A-102',
        params: {
          title: 'Foundation Plan',
          totalWidth: 40,
          totalDepth: 30,
          foundationType: 'slab',
          walls: [
            {
              x: 0,
              y: 0,
              length: 40,
              orientation: 'horizontal',
              thickness: 1,
              footingWidth: 2,
            },
            {
              x: 0,
              y: 29,
              length: 40,
              orientation: 'horizontal',
              thickness: 1,
              footingWidth: 2,
            },
            {
              x: 0,
              y: 0,
              length: 30,
              orientation: 'vertical',
              thickness: 1,
              footingWidth: 2,
            },
            {
              x: 39,
              y: 0,
              length: 30,
              orientation: 'vertical',
              thickness: 1,
              footingWidth: 2,
            },
          ],
          piers: [],
        },
      },
      {
        kind: 'plan',
        sheet: 'A-103',
        rooms: [
          {
            name: 'Living Room',
            x: 0,
            y: 0,
            width: 20,
            depth: 16,
            doors: [{ wall: 'south', position: 0.5, width: 3 }],
            windows: [{ wall: 'north', position: 0.5, width: 6 }],
          },
          {
            name: 'Kitchen',
            x: 20,
            y: 0,
            width: 20,
            depth: 16,
            windows: [{ wall: 'east', position: 0.5, width: 4 }],
          },
          {
            name: 'Bedroom',
            x: 0,
            y: 16,
            width: 20,
            depth: 14,
            doors: [{ wall: 'north', position: 0.5, width: 2.5 }],
            windows: [{ wall: 'south', position: 0.5, width: 4 }],
          },
          {
            name: 'Bathroom',
            x: 20,
            y: 16,
            width: 10,
            depth: 7,
            doors: [{ wall: 'west', position: 0.5, width: 2.5 }],
          },
        ],
        sectionCuts: [
          { label: 'A', axis: 'horizontal', position: 15 },
          { label: 'B', axis: 'vertical', position: 20 },
        ],
        mepSymbols: [],
        showSqFt: true,
        showSymbolLegend: true,
        wallThickness: 0.5,
        scale: '1/4" = 1\'-0"',
        titleBlock: { ...titleBlock, sheet: 'A-103', scale: '1/4" = 1\'-0"' },
      },
      {
        kind: 'elevation',
        sheet: 'A-201',
        facade: 'north',
        buildingWidth: 40,
        stories: [{ height: 9 }],
        roof: { type: 'gable', overhang: 1.5, pitchRiseOver12: 6 },
        siding: 'wood-lap',
        openings: [{ type: 'window', x: 15, width: 6, height: 4, sill: 3 }],
        title: 'North Elevation',
        scale: '1/4" = 1\'-0"',
        titleBlock: { ...titleBlock, sheet: 'A-201', scale: '1/4" = 1\'-0"' },
      },
      {
        kind: 'elevation',
        sheet: 'A-202',
        facade: 'south',
        buildingWidth: 40,
        stories: [{ height: 9 }],
        roof: { type: 'gable', overhang: 1.5, pitchRiseOver12: 6 },
        siding: 'wood-lap',
        openings: [
          { type: 'door', x: 10, width: 3, height: 7, sill: 0 },
          { type: 'window', x: 25, width: 4, height: 4, sill: 3 },
        ],
        title: 'South Elevation',
        scale: '1/4" = 1\'-0"',
        titleBlock: { ...titleBlock, sheet: 'A-202', scale: '1/4" = 1\'-0"' },
      },
      {
        kind: 'elevation',
        sheet: 'A-203',
        facade: 'east',
        buildingWidth: 30,
        stories: [{ height: 9 }],
        roof: {
          type: 'gable',
          showGableEnd: true,
          overhang: 1.5,
          pitchRiseOver12: 6,
        },
        siding: 'wood-lap',
        openings: [{ type: 'window', x: 12, width: 4, height: 4, sill: 3 }],
        title: 'East Elevation',
        scale: '1/4" = 1\'-0"',
        titleBlock: { ...titleBlock, sheet: 'A-203', scale: '1/4" = 1\'-0"' },
      },
      {
        kind: 'elevation',
        sheet: 'A-204',
        facade: 'west',
        buildingWidth: 30,
        stories: [{ height: 9 }],
        roof: {
          type: 'gable',
          showGableEnd: true,
          overhang: 1.5,
          pitchRiseOver12: 6,
        },
        siding: 'wood-lap',
        openings: [{ type: 'window', x: 12, width: 4, height: 4, sill: 3 }],
        title: 'West Elevation',
        scale: '1/4" = 1\'-0"',
        titleBlock: { ...titleBlock, sheet: 'A-204', scale: '1/4" = 1\'-0"' },
      },
      {
        kind: 'section',
        sheet: 'A-301',
        direction: 'transverse',
        buildingWidth: 30,
        stories: [{ height: 9 }],
        roofFraming: 'rafters',
        rooms: [
          { name: 'Bedroom', x: 0, width: 14, storyIndex: 0 },
          { name: 'Living', x: 14, width: 16, storyIndex: 0 },
        ],
        openings: [],
        title: 'Building Section A-A',
        scale: '1/2" = 1\'-0"',
        titleBlock: { ...titleBlock, sheet: 'A-301', scale: '1/2" = 1\'-0"' },
      },
      {
        kind: 'detail',
        sheet: 'A-401',
        title: 'Typical Exterior Wall Section',
        detailKind: 'wall-section',
        detailNumber: '1 / A-401',
        referenceSheet: 'A-301',
        layers: [
          {
            label: 'Asphalt Shingles',
            thickness: 0.5,
            pattern: 'asphalt-shingles',
          },
          {
            label: 'Roof Sheathing (5/8")',
            thickness: 0.625,
            pattern: 'sheathing',
          },
          {
            label: 'R-38 Batt Insulation',
            thickness: 10,
            pattern: 'insulation-batt',
          },
          { label: 'Gypsum Board (5/8")', thickness: 0.625, pattern: 'gypsum' },
        ],
        scale: '1-1/2" = 1\'-0"',
        titleBlock: { ...titleBlock, sheet: 'A-401', scale: '1-1/2" = 1\'-0"' },
      },
    ],
  };
}

// ─── Render helpers ──────────────────────────────────────────────────────────

export interface RenderedSheet {
  sheet: string;
  kind: Sheet['kind'];
  title: string;
  svg: string;
}

function applyMetaToTitleBlock<
  T extends {
    projectName?: string;
    studentId?: string;
    date?: string;
    drawnBy?: string;
  },
>(tb: T, doc: CompetitionDocument): T {
  return {
    ...tb,
    projectName: doc.meta.projectName || tb.projectName,
    studentId: doc.meta.studentId || tb.studentId,
    date: doc.meta.date || tb.date,
    drawnBy: doc.meta.drawnBy || tb.drawnBy,
  };
}

export function renderSheet(
  sheet: Sheet,
  doc: CompetitionDocument,
): RenderedSheet {
  const tb = applyMetaToTitleBlock(
    'titleBlock' in sheet ? sheet.titleBlock : {},
    doc,
  );
  switch (sheet.kind) {
    case 'site': {
      const params = applyMetaToTitleBlock(sheet.params, doc);
      return {
        sheet: sheet.sheet,
        kind: 'site',
        title: params.title,
        svg: generateSitePlanSVG(params),
      };
    }
    case 'foundation': {
      const params = applyMetaToTitleBlock(sheet.params, doc);
      return {
        sheet: sheet.sheet,
        kind: 'foundation',
        title: params.title,
        svg: generateFoundationPlanSVG({ ...params, sheet: sheet.sheet }),
      };
    }
    case 'plan': {
      const totalWidth = Math.max(...sheet.rooms.map((r) => r.x + r.width), 1);
      const totalDepth = Math.max(...sheet.rooms.map((r) => r.y + r.depth), 1);
      return {
        sheet: sheet.sheet,
        kind: 'plan',
        title: 'Floor Plan',
        svg: generateFloorPlanSVG({
          title: 'Floor Plan',
          totalWidth,
          totalDepth,
          wallThickness: sheet.wallThickness,
          rooms: sheet.rooms,
          showDimensions: true,
          showLabels: true,
          showSqFt: sheet.showSqFt,
          sectionCuts: sheet.sectionCuts,
          titleBlock: tb,
          mepSymbols: sheet.mepSymbols,
          showSymbolLegend: sheet.showSymbolLegend,
        }),
      };
    }
    case 'elevation': {
      return {
        sheet: sheet.sheet,
        kind: 'elevation',
        title: sheet.title,
        svg: generateElevationSVG({
          title: sheet.title,
          facade: sheet.facade,
          width: sheet.buildingWidth,
          stories: sheet.stories,
          openings: sheet.openings,
          roof: sheet.roof
            ? {
                type: sheet.roof.type,
                pitch: sheet.roof.pitchRiseOver12,
                overhang: sheet.roof.overhang,
                showGableEnd: sheet.roof.showGableEnd,
              }
            : undefined,
          siding: sheet.siding,
          scale: sheet.scale,
          showDimensions: true,
          showLabels: true,
          sheetNumber: sheet.sheet,
          projectName: doc.meta.projectName,
          drawnBy: doc.meta.studentId,
          date: doc.meta.date,
        }),
      };
    }
    case 'section': {
      return {
        sheet: sheet.sheet,
        kind: 'section',
        title: sheet.title,
        svg: generateSectionSVG({
          title: sheet.title,
          direction: sheet.direction,
          cutLineLabel: sheet.sheet.endsWith('301')
            ? 'A-A'
            : sheet.sheet.endsWith('302')
              ? 'B-B'
              : undefined,
          width: sheet.buildingWidth,
          stories: sheet.stories,
          rooms: sheet.rooms,
          openings: sheet.openings,
          roof: { framing: sheet.roofFraming, pitch: 6, overhang: 1.5 },
          foundation: { type: 'slab' },
          showDimensions: true,
          showLabels: true,
          showMaterialCallouts: true,
          scale: sheet.scale,
          sheetNumber: sheet.sheet,
          projectName: doc.meta.projectName,
          drawnBy: doc.meta.studentId,
          date: doc.meta.date,
        }),
      };
    }
    case 'detail': {
      return {
        sheet: sheet.sheet,
        kind: 'detail',
        title: sheet.title,
        svg: generateDetailSVG({
          title: sheet.title,
          kind: sheet.detailKind,
          layers: sheet.layers,
          scaleNotation: sheet.scale,
          sheet: sheet.sheet,
          projectName: doc.meta.projectName,
          studentId: doc.meta.studentId,
          date: doc.meta.date,
          drawnBy: doc.meta.drawnBy,
          calloutLabel: sheet.detailNumber,
        }),
      };
    }
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────

interface CompetitionContextValue {
  doc: CompetitionDocument;
  setDoc: (d: CompetitionDocument) => void;
  updateDoc: (fn: (d: CompetitionDocument) => CompetitionDocument) => void;
  rendered: RenderedSheet[];

  // Layer toggling
  toggleLayer: (id: LayerId) => void;
  toggleLayerLock: (id: LayerId) => void;
  layerState: (id: LayerId) => LayerState | undefined;

  // Checkpoints
  checkpoints: CheckpointRecord[];
  refreshCheckpoints: () => Promise<void>;
  createCheckpoint: (name: string) => Promise<void>;
  restoreCheckpoint: (id: string) => Promise<void>;
  removeCheckpoint: (id: string) => Promise<void>;
  restoreLastKnownGood: () => Promise<void>;
}

const Ctx = createContext<CompetitionContextValue | null>(null);

export function CompetitionProvider({ children }: { children: ReactNode }) {
  const [doc, setDocState] = useState<CompetitionDocument>(() =>
    createDefaultDocument(),
  );
  const [checkpoints, setCheckpoints] = useState<CheckpointRecord[]>([]);
  const autosaveTimer = useRef<number | null>(null);

  const setDoc = useCallback((d: CompetitionDocument) => {
    setDocState({ ...d, updatedAt: new Date().toISOString() });
  }, []);
  const updateDoc = useCallback(
    (fn: (d: CompetitionDocument) => CompetitionDocument) => {
      setDocState((prev) => ({
        ...fn(prev),
        updatedAt: new Date().toISOString(),
      }));
    },
    [],
  );

  // Render all sheets (memoized on doc identity).
  const rendered = useMemo(
    () => doc.sheets.map((s) => renderSheet(s, doc)),
    [doc],
  );

  // Layer helpers
  const toggleLayer = useCallback(
    (id: LayerId) =>
      updateDoc((d) => ({
        ...d,
        layers: d.layers.map((l) =>
          l.id === id ? { ...l, visible: !l.visible } : l,
        ),
      })),
    [updateDoc],
  );
  const toggleLayerLock = useCallback(
    (id: LayerId) =>
      updateDoc((d) => ({
        ...d,
        layers: d.layers.map((l) =>
          l.id === id ? { ...l, locked: !l.locked } : l,
        ),
      })),
    [updateDoc],
  );
  const layerState = useCallback(
    (id: LayerId) => doc.layers.find((l) => l.id === id),
    [doc.layers],
  );

  // Checkpoint API
  const refreshCheckpoints = useCallback(async () => {
    try {
      const list = await listCheckpoints();
      setCheckpoints(list);
    } catch (e) {
      console.warn('[competition] checkpoint list failed', e);
    }
  }, []);

  const createCheckpoint = useCallback(
    async (name: string) => {
      await saveCheckpoint(name || 'Checkpoint', doc);
      // A user-marked checkpoint IS the definition of "last known good".
      // Autosaves intentionally do NOT overwrite the panic record — this
      // way the "Restore LKG" button always takes the judge back to the
      // most recent state the competitor deliberately approved.
      await savePanic(doc).catch(() => {
        /* ignore */
      });
      await refreshCheckpoints();
    },
    [doc, refreshCheckpoints],
  );

  const restoreCheckpoint = useCallback(
    async (id: string) => {
      const rec = await loadCheckpoint(id);
      if (rec) setDoc(rec.doc);
    },
    [setDoc],
  );

  const removeCheckpoint = useCallback(
    async (id: string) => {
      await deleteCheckpoint(id);
      await refreshCheckpoints();
    },
    [refreshCheckpoints],
  );

  const restoreLastKnownGood = useCallback(async () => {
    const p = await loadPanic();
    if (p) setDoc(p.doc);
  }, [setDoc]);

  // On mount: load checkpoints. Do NOT seed a panic record — the panic
  // ("last known good") record is only written when the user manually
  // creates a checkpoint, so an empty default shouldn't pre-populate it.
  useEffect(() => {
    void refreshCheckpoints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave every 60s if doc changes. Autosave is NOT the same as the
  // panic record — we rotate 30 autosaves for "oh no I lost work" but
  // leave the panic / LKG record alone so it preserves user intent.
  useEffect(() => {
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      saveAutosave(doc).catch(() => {
        /* ignore */
      });
    }, 60_000);
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, [doc]);

  const value: CompetitionContextValue = {
    doc,
    setDoc,
    updateDoc,
    rendered,
    toggleLayer,
    toggleLayerLock,
    layerState,
    checkpoints,
    refreshCheckpoints,
    createCheckpoint,
    restoreCheckpoint,
    removeCheckpoint,
    restoreLastKnownGood,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCompetition(): CompetitionContextValue {
  const c = useContext(Ctx);
  if (!c)
    throw new Error('useCompetition must be used within CompetitionProvider');
  return c;
}
