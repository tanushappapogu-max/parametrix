import { Database } from './database.ts';
export type Model = string;

export type Message = Omit<
  Database['public']['Tables']['messages']['Row'],
  'content' | 'role'
> & {
  role: 'user' | 'assistant';
  content: Content;
};

export type CoreMessage = Pick<Message, 'id' | 'role' | 'content'>;

export type ToolCall = {
  name: string;
  status: 'pending' | 'error';
  id?: string;
  result?: { id: string };
};

export type Content = {
  text?: string;
  model?: Model;
  // When the user sends an error, its related to the fix with AI function
  // When the assistant sends an error, its related to any error that occurred during generation
  error?: string;
  artifact?: ParametricArtifact;
  index?: number;
  images?: string[];
  mesh?: Mesh;
  // Auto-generated renders of uploaded STL from multiple angles (for AI analysis)
  meshRenders?: string[];
  // Bounding box dimensions of uploaded STL in mm
  meshBoundingBox?: BoundingBox;
  // Filename for the uploaded mesh (sanitized, for use in OpenSCAD import())
  meshFilename?: string;
  // For streaming support - shows in-progress tool calls
  toolCalls?: ToolCall[];
  thinking?: boolean;
  plan?: DesignPlan;
  floorPlan?: string; // SVG string
  // Architectural site plan SVG (sheet A-101) — top-down lot view with
  // property lines, setbacks, driveway, north arrow, and title block.
  sitePlan?: string;
  // Architectural foundation plan SVG (sheet A-102) — foundation walls,
  // footings (dashed hidden lines), piers, and optional structural grid.
  foundationPlan?: string;
  // Architectural elevation views (facade drawings). One entry per facade.
  elevations?: Array<{
    facade: string;
    title: string;
    svg: string;
  }>;
  // Architectural section views (vertical cuts through building).
  sections?: Array<{
    cutLabel: string;
    title: string;
    direction: 'longitudinal' | 'transverse';
    svg: string;
  }>;
  // Detail / callout drawings (wall sections, eaves, footing details, etc.)
  details?: Array<{
    kind: string;
    title: string;
    svg: string;
  }>;
  requestedView?:
    | 'isometric'
    | 'top'
    | 'front'
    | 'side'
    | 'perspective'
    | 'exploded';
  agentTurn?: number;
  validationReport?: ValidationIssue[];
};

export type MeshFileType = string;

export type Mesh = {
  id: string;
  fileType: MeshFileType;
};

export type BoundingBox = {
  x: number;
  y: number;
  z: number;
};

export type ParametricArtifact = {
  title: string;
  version: string;
  code: string;
  parameters: Parameter[];
};

export type ParameterOption = { value: string | number; label: string };

export type ParameterRange = { min?: number; max?: number; step?: number };

export type ParameterType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'string[]'
  | 'number[]'
  | 'boolean[]';

export type Parameter = {
  name: string;
  displayName: string;
  value: string | boolean | number | string[] | number[] | boolean[];
  defaultValue: string | boolean | number | string[] | number[] | boolean[];
  // Type should always exist, but old messages don't have it.
  type?: ParameterType;
  description?: string;
  group?: string;
  range?: ParameterRange;
  options?: ParameterOption[];
  maxLength?: number;
};

export type Conversation = Database['public']['Tables']['conversations']['Row'];

export type DesignPlan = {
  title: string;
  overview: string;
  steps: Array<{ id: string; action: string; tool: string }>;
  materials: string[];
  complexity: 'simple' | 'medium' | 'complex';
};

export type ValidationIssue = {
  type: 'error' | 'warning' | 'info';
  message: string;
  suggestion?: string;
};
