// AIA CAD Layer Guidelines — default layer definitions for the
// TSA CAD Architecture competition. The judge rubric explicitly
// calls out "use of appropriate standards" which, for CAD, means
// AIA layer naming. Toggling these layers lets a single floor-plan
// sheet serve as both an architectural plan and a reflected
// ceiling plan / electrical plan / plumbing plan / HVAC plan.

export type LayerId =
  | 'A-WALL'
  | 'A-DOOR'
  | 'A-GLAZ' // windows / glazing
  | 'A-FLOR' // floor finish / furniture
  | 'A-ROOF'
  | 'A-ANNO-DIMS'
  | 'A-ANNO-TEXT'
  | 'A-ANNO-SYMB' // section/detail markers
  | 'A-ANNO-TTLB' // title block
  | 'A-ANNO-LEGN' // legend
  | 'S-GRID' // structural grid
  | 'S-FNDN' // foundation
  | 'S-COLS' // columns
  | 'E-POWR' // power receptacles
  | 'E-LITE' // lighting
  | 'P-FIXT' // plumbing fixtures
  | 'M-HVAC'; // HVAC

export interface LayerDef {
  id: LayerId;
  label: string;
  description: string;
  color: string; // hex, used for on-screen toggle only
  defaultVisible: boolean;
  defaultLocked: boolean;
  category:
    | 'architectural'
    | 'structural'
    | 'electrical'
    | 'plumbing'
    | 'mechanical'
    | 'annotation';
  lineWeightMm: number; // per AIA line-weight convention
}

export const LAYER_DEFS: Record<LayerId, LayerDef> = {
  'A-WALL': {
    id: 'A-WALL',
    label: 'Walls',
    description: 'Architectural walls (cut lines + poché)',
    color: '#111111',
    defaultVisible: true,
    defaultLocked: false,
    category: 'architectural',
    lineWeightMm: 0.5,
  },
  'A-DOOR': {
    id: 'A-DOOR',
    label: 'Doors',
    description: 'Door leafs and swing arcs',
    color: '#111111',
    defaultVisible: true,
    defaultLocked: false,
    category: 'architectural',
    lineWeightMm: 0.25,
  },
  'A-GLAZ': {
    id: 'A-GLAZ',
    label: 'Windows',
    description: 'Glazing / windows',
    color: '#0d47a1',
    defaultVisible: true,
    defaultLocked: false,
    category: 'architectural',
    lineWeightMm: 0.25,
  },
  'A-FLOR': {
    id: 'A-FLOR',
    label: 'Floor / Furniture',
    description: 'Floor finishes and furniture',
    color: '#555555',
    defaultVisible: true,
    defaultLocked: false,
    category: 'architectural',
    lineWeightMm: 0.18,
  },
  'A-ROOF': {
    id: 'A-ROOF',
    label: 'Roof',
    description: 'Roof outlines and ridge lines',
    color: '#111111',
    defaultVisible: true,
    defaultLocked: false,
    category: 'architectural',
    lineWeightMm: 0.35,
  },
  'A-ANNO-DIMS': {
    id: 'A-ANNO-DIMS',
    label: 'Dimensions',
    description: 'Dimension strings and tick marks',
    color: '#c62828',
    defaultVisible: true,
    defaultLocked: false,
    category: 'annotation',
    lineWeightMm: 0.18,
  },
  'A-ANNO-TEXT': {
    id: 'A-ANNO-TEXT',
    label: 'Text / Notes',
    description: 'Room labels and callout notes',
    color: '#111111',
    defaultVisible: true,
    defaultLocked: false,
    category: 'annotation',
    lineWeightMm: 0.18,
  },
  'A-ANNO-SYMB': {
    id: 'A-ANNO-SYMB',
    label: 'Symbols / Markers',
    description: 'Section cut markers, detail callouts',
    color: '#111111',
    defaultVisible: true,
    defaultLocked: false,
    category: 'annotation',
    lineWeightMm: 0.35,
  },
  'A-ANNO-TTLB': {
    id: 'A-ANNO-TTLB',
    label: 'Title Block',
    description: 'Sheet title block and border',
    color: '#111111',
    defaultVisible: true,
    defaultLocked: true,
    category: 'annotation',
    lineWeightMm: 0.35,
  },
  'A-ANNO-LEGN': {
    id: 'A-ANNO-LEGN',
    label: 'Legend',
    description: 'Symbol legend box',
    color: '#111111',
    defaultVisible: true,
    defaultLocked: false,
    category: 'annotation',
    lineWeightMm: 0.18,
  },
  'S-GRID': {
    id: 'S-GRID',
    label: 'Structural Grid',
    description: 'Column grid lines and bubbles (A/1 ... )',
    color: '#6a1b9a',
    defaultVisible: false,
    defaultLocked: false,
    category: 'structural',
    lineWeightMm: 0.18,
  },
  'S-FNDN': {
    id: 'S-FNDN',
    label: 'Foundation',
    description: 'Footings, piers, foundation walls',
    color: '#4e342e',
    defaultVisible: true,
    defaultLocked: false,
    category: 'structural',
    lineWeightMm: 0.35,
  },
  'S-COLS': {
    id: 'S-COLS',
    label: 'Columns',
    description: 'Structural columns',
    color: '#4e342e',
    defaultVisible: true,
    defaultLocked: false,
    category: 'structural',
    lineWeightMm: 0.35,
  },
  'E-POWR': {
    id: 'E-POWR',
    label: 'Power',
    description: 'Electrical receptacles',
    color: '#f57c00',
    defaultVisible: true,
    defaultLocked: false,
    category: 'electrical',
    lineWeightMm: 0.18,
  },
  'E-LITE': {
    id: 'E-LITE',
    label: 'Lighting',
    description: 'Light fixtures and switches (RCP)',
    color: '#fbc02d',
    defaultVisible: true,
    defaultLocked: false,
    category: 'electrical',
    lineWeightMm: 0.18,
  },
  'P-FIXT': {
    id: 'P-FIXT',
    label: 'Plumbing Fixtures',
    description: 'Plumbing fixtures (toilet, sink, tub)',
    color: '#0288d1',
    defaultVisible: true,
    defaultLocked: false,
    category: 'plumbing',
    lineWeightMm: 0.18,
  },
  'M-HVAC': {
    id: 'M-HVAC',
    label: 'HVAC',
    description: 'Supply / return registers, thermostat',
    color: '#388e3c',
    defaultVisible: true,
    defaultLocked: false,
    category: 'mechanical',
    lineWeightMm: 0.18,
  },
};

export const LAYER_IDS: LayerId[] = Object.keys(LAYER_DEFS) as LayerId[];

export interface LayerState {
  id: LayerId;
  visible: boolean;
  locked: boolean;
}

export function defaultLayerStates(): LayerState[] {
  return LAYER_IDS.map((id) => ({
    id,
    visible: LAYER_DEFS[id].defaultVisible,
    locked: LAYER_DEFS[id].defaultLocked,
  }));
}
