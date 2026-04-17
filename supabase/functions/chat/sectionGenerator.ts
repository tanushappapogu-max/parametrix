// Architectural section view (building cut-through) SVG generator.
//
// A section exposes the construction of a building by cutting vertically
// through it. Unlike an elevation (which shows an exterior facade), a
// section shows interior structure: foundation footings + slab, floor
// systems, wall assemblies, ceiling joists / trusses, roof construction,
// interior partitions, and openings in cut walls.
//
// TSA CAD Architecture rubric targets:
//   Layout > Views (x2)    — sections are a required architectural view
//   Layout > Detailing (x2) — cut sections showcase construction detail
//   Arch Application > Use of Symbols — poche hatching, material fills
//   Arch Application > Standards — proper section conventions

export type SectionDirection = 'longitudinal' | 'transverse';
export type SectionRoofFraming =
  | 'rafters'
  | 'trusses'
  | 'flat-joists'
  | 'cathedral';

export interface SectionRoom {
  name: string;
  x: number; // ft from left cut edge
  width: number; // ft
  storyIndex: number;
  ceilingHeight?: number; // override story ceiling (for cathedral / drop ceilings)
}

export interface SectionOpening {
  type: 'door' | 'window' | 'passage';
  x: number; // ft from left
  storyIndex: number;
  sill?: number; // window only
  height: number; // ft
  width: number; // ft
  label?: string;
}

export interface SectionStory {
  height: number; // floor-to-floor
  floorJoistDepth?: number; // in — default 10 (2x10)
  subfloorThickness?: number; // in — default 0.75
  label?: string;
}

export interface SectionParams {
  title: string;
  direction: SectionDirection;
  cutLineLabel?: string; // e.g. "A-A" matches section marker on floor plan
  width: number; // ft of the cut
  stories: SectionStory[];
  rooms?: SectionRoom[];
  openings?: SectionOpening[];
  roof?: {
    framing: SectionRoofFraming;
    pitch?: number; // rise/12
    overhang?: number;
    ridgeBeamDepth?: number; // in
    memberSpacing?: number; // in o.c., default 16
    memberDepth?: number; // in, default 10
  };
  foundation?: {
    type: 'slab' | 'crawl' | 'basement';
    footingWidth?: number; // ft, default 2
    footingDepth?: number; // ft, default 1
    wallThickness?: number; // ft, default 0.67 (8")
    frostDepth?: number; // ft below grade, default 3.5
    basementHeight?: number; // ft if type=basement
    slabThickness?: number; // ft, default 0.33 (4")
  };
  showDimensions?: boolean;
  showLabels?: boolean;
  showMaterialCallouts?: boolean;
  scale?: string;
  sheetNumber?: string;
  projectName?: string;
  drawnBy?: string;
  date?: string;
}

const PX_PER_FT = 28;
const M_LEFT = 110;
const M_RIGHT = 150;
const M_TOP = 70;
const M_BOTTOM = 130;

function fmtFt(ft: number): string {
  const whole = Math.floor(ft);
  const inches = Math.round((ft - whole) * 12);
  if (inches === 0) return `${whole}'-0"`;
  return `${whole}'-${inches}"`;
}

function archTick(x: number, y: number, vertical = false): string {
  const len = 6;
  return vertical
    ? `<line x1="${x - len / 2}" y1="${y + len / 2}" x2="${x + len / 2}" y2="${y - len / 2}" stroke="#111" stroke-width="1"/>`
    : `<line x1="${x - len / 2}" y1="${y - len / 2}" x2="${x + len / 2}" y2="${y + len / 2}" stroke="#111" stroke-width="1"/>`;
}

// Hatching / poche pattern library — these are architectural standards.
function pochePatterns(): string {
  return `
    <pattern id="poche-concrete" patternUnits="userSpaceOnUse" width="7" height="7">
      <rect width="7" height="7" fill="#b5b2a8"/>
      <circle cx="1.5" cy="1.5" r="0.4" fill="#555"/>
      <circle cx="4.5" cy="3" r="0.5" fill="#555"/>
      <circle cx="2" cy="5.5" r="0.4" fill="#555"/>
      <circle cx="5.5" cy="5.5" r="0.3" fill="#555"/>
    </pattern>
    <pattern id="poche-cmu" patternUnits="userSpaceOnUse" width="16" height="8">
      <rect width="16" height="8" fill="#c8c5b8"/>
      <path d="M0,0 L16,0 M0,8 L16,8 M8,0 L8,8" stroke="#555" stroke-width="0.6" fill="none"/>
      <path d="M2,2 L6,2 L6,6 L2,6 Z M10,2 L14,2 L14,6 L10,6 Z" stroke="#888" stroke-width="0.4" fill="none"/>
    </pattern>
    <pattern id="poche-insulation" patternUnits="userSpaceOnUse" width="12" height="6">
      <rect width="12" height="6" fill="#f5efd4"/>
      <path d="M0,3 Q3,0 6,3 T12,3" stroke="#c98c36" stroke-width="0.8" fill="none"/>
    </pattern>
    <pattern id="poche-wood-section" patternUnits="userSpaceOnUse" width="8" height="8">
      <rect width="8" height="8" fill="#d4b886"/>
      <path d="M0,2 Q4,1 8,2 M0,5 Q4,4 8,5" stroke="#6a4a24" stroke-width="0.5" fill="none"/>
    </pattern>
    <pattern id="poche-earth" patternUnits="userSpaceOnUse" width="12" height="12">
      <rect width="12" height="12" fill="#c9b089"/>
      <path d="M0,0 L4,4 M6,2 L10,6 M2,8 L5,11 M8,10 L11,12" stroke="#5a3e20" stroke-width="0.5"/>
    </pattern>
    <pattern id="poche-gravel" patternUnits="userSpaceOnUse" width="10" height="10">
      <rect width="10" height="10" fill="#d8d2c3"/>
      <circle cx="2" cy="2" r="1.2" fill="#8a8068" stroke="#555" stroke-width="0.3"/>
      <circle cx="7" cy="4" r="1" fill="#8a8068" stroke="#555" stroke-width="0.3"/>
      <circle cx="4" cy="7" r="1.4" fill="#8a8068" stroke="#555" stroke-width="0.3"/>
      <circle cx="8.5" cy="8.5" r="0.9" fill="#8a8068" stroke="#555" stroke-width="0.3"/>
    </pattern>
    <pattern id="poche-drywall" patternUnits="userSpaceOnUse" width="6" height="6">
      <rect width="6" height="6" fill="#f0ede4"/>
      <line x1="0" y1="0" x2="6" y2="6" stroke="#bbb" stroke-width="0.3"/>
    </pattern>`;
}

export function generateSectionSVG(params: SectionParams): string {
  const fnd = {
    type: 'crawl' as const,
    footingWidth: 2,
    footingDepth: 1,
    wallThickness: 0.67,
    frostDepth: 3.5,
    basementHeight: 8,
    slabThickness: 0.33,
    ...(params.foundation ?? {}),
  };
  const roof = {
    framing: 'rafters' as const,
    pitch: 6,
    overhang: 1,
    memberSpacing: 16,
    memberDepth: 10,
    ridgeBeamDepth: 12,
    ...(params.roof ?? {}),
  };
  const scale = params.scale ?? `1/2" = 1'-0"`;

  const wallH = params.stories.reduce((s, st) => s + st.height, 0);
  const roofRise = ((params.width / 2) * (roof.pitch ?? 6)) / 12;

  // Depth below grade: foundation type drives this
  let belowGrade = fnd.footingDepth + 0.5;
  if (fnd.type === 'crawl') belowGrade = Math.max(belowGrade, 3);
  if (fnd.type === 'basement')
    belowGrade = fnd.basementHeight + fnd.footingDepth;

  const totalH = belowGrade + wallH + roofRise + 1; // +1 padding
  const svgW = params.width * PX_PER_FT + M_LEFT + M_RIGHT;
  const svgH = totalH * PX_PER_FT + M_TOP + M_BOTTOM;

  const gradeY = M_TOP + (roofRise + wallH) * PX_PER_FT;
  const toX = (ft: number) => M_LEFT + ft * PX_PER_FT;
  const toYAbove = (ft: number) => gradeY - ft * PX_PER_FT;
  const toYBelow = (ft: number) => gradeY + ft * PX_PER_FT;

  const wallLeft = toX(0);
  const wallRight = toX(params.width);
  const wallW = params.width * PX_PER_FT;
  const wt = fnd.wallThickness * PX_PER_FT;

  // Story floor elevations (ft above grade, bottom of story 1 is at foundation top)
  const storyBottoms: number[] = [0]; // story 0 floor at grade (slab-on-grade); adjusted below
  for (let i = 0; i < params.stories.length - 1; i++) {
    storyBottoms.push(storyBottoms[i] + params.stories[i].height);
  }
  const topOfWall = wallH;

  // Raise story 0 if crawl or basement
  let story0Floor = 0;
  if (fnd.type === 'crawl') story0Floor = 2; // 2 ft above grade
  if (fnd.type === 'basement') story0Floor = 0; // basement slab is below grade, story 0 is subfloor above
  const floorOffsets = storyBottoms.map((s) => s + story0Floor);
  const ceilingOfStory = (i: number) =>
    floorOffsets[i] + params.stories[i].height;

  // ── Background ──
  const bg = `<rect width="${svgW}" height="${svgH}" fill="#fafaf8"/>`;
  const sky = `<rect x="0" y="0" width="${svgW}" height="${gradeY}" fill="#f0f4f8" opacity="0.6"/>`;

  // ── Earth (below grade) with gravel base ──
  const earth = `<rect x="0" y="${gradeY}" width="${svgW}" height="${svgH - gradeY}" fill="url(#poche-earth)"/>`;

  // ── Foundation ──
  let foundation = '';
  // Footing
  const footW = fnd.footingWidth * PX_PER_FT;
  const footH = fnd.footingDepth * PX_PER_FT;
  const frostY = toYBelow(fnd.frostDepth);
  // Left footing
  foundation += `<rect x="${wallLeft - footW / 2 - wt / 2}" y="${frostY - footH}" width="${footW}" height="${footH}" fill="url(#poche-concrete)" stroke="#222" stroke-width="1.5"/>`;
  // Right footing
  foundation += `<rect x="${wallRight - footW / 2 + wt / 2}" y="${frostY - footH}" width="${footW}" height="${footH}" fill="url(#poche-concrete)" stroke="#222" stroke-width="1.5"/>`;

  // Foundation walls (from footing top to above grade or basement top)
  let fdnWallTopY: number;
  if (fnd.type === 'basement') {
    fdnWallTopY = toYAbove(story0Floor); // bottom of story 0 floor joists
  } else if (fnd.type === 'crawl') {
    fdnWallTopY = toYAbove(story0Floor);
  } else {
    // slab
    fdnWallTopY = gradeY;
  }
  foundation += `<rect x="${wallLeft - wt / 2}" y="${fdnWallTopY}" width="${wt}" height="${frostY - footH - fdnWallTopY}" fill="url(#poche-concrete)" stroke="#222" stroke-width="1.5"/>`;
  foundation += `<rect x="${wallRight - wt / 2}" y="${fdnWallTopY}" width="${wt}" height="${frostY - footH - fdnWallTopY}" fill="url(#poche-concrete)" stroke="#222" stroke-width="1.5"/>`;

  // Slab (for slab-on-grade or basement slab)
  let slab = '';
  const slabTh = fnd.slabThickness * PX_PER_FT;
  if (fnd.type === 'slab') {
    // Gravel under slab
    slab += `<rect x="${wallLeft + wt / 2}" y="${gradeY}" width="${wallW - wt}" height="${6}" fill="url(#poche-gravel)"/>`;
    slab += `<rect x="${wallLeft + wt / 2}" y="${gradeY - slabTh}" width="${wallW - wt}" height="${slabTh}" fill="url(#poche-concrete)" stroke="#222" stroke-width="1.2"/>`;
  } else if (fnd.type === 'basement') {
    const basementFloorY = toYBelow(fnd.basementHeight);
    slab += `<rect x="${wallLeft - wt / 2}" y="${basementFloorY}" width="${wallW + wt}" height="${slabTh}" fill="url(#poche-concrete)" stroke="#222" stroke-width="1.2"/>`;
    slab += `<rect x="${wallLeft - wt / 2}" y="${basementFloorY + slabTh}" width="${wallW + wt}" height="${4}" fill="url(#poche-gravel)"/>`;
  }

  // ── Floor systems between stories ──
  let floors = '';
  for (let i = 0; i < params.stories.length; i++) {
    const joistDepth =
      ((params.stories[i].floorJoistDepth ?? 10) / 12) * PX_PER_FT;
    const subfloor =
      ((params.stories[i].subfloorThickness ?? 0.75) / 12) * PX_PER_FT;
    const floorY = toYAbove(floorOffsets[i]);
    // Joist cavity (filled with insulation poche for floors over unheated space)
    const showInsulation = i === 0 && fnd.type !== 'basement';
    floors += `<rect x="${wallLeft + wt / 2}" y="${floorY}" width="${wallW - wt}" height="${joistDepth}" fill="${showInsulation ? 'url(#poche-insulation)' : '#f5f1e4'}" stroke="#444" stroke-width="0.8"/>`;
    // Draw joist "I" cross-sections at regular intervals
    const joistSpacing = 16; // in o.c.
    const joistPx = (joistSpacing / 12) * PX_PER_FT;
    for (
      let x = wallLeft + wt / 2 + joistPx / 2;
      x < wallRight - wt / 2;
      x += joistPx
    ) {
      floors += `<rect x="${x - 1}" y="${floorY}" width="2" height="${joistDepth}" fill="#8a6a3a" stroke="#4a2a10" stroke-width="0.3"/>`;
    }
    // Subfloor
    floors += `<rect x="${wallLeft + wt / 2}" y="${floorY - subfloor}" width="${wallW - wt}" height="${subfloor}" fill="url(#poche-wood-section)" stroke="#222" stroke-width="0.8"/>`;
  }

  // Ceiling at top story (attic floor joists)
  const topJoistY = toYAbove(topOfWall + story0Floor);
  const topJoistDepth = 10 * (PX_PER_FT / 12);
  floors += `<rect x="${wallLeft + wt / 2}" y="${topJoistY - topJoistDepth}" width="${wallW - wt}" height="${topJoistDepth}" fill="url(#poche-insulation)" stroke="#444" stroke-width="0.8"/>`;

  // ── Walls (stud walls, cut) ──
  const studCavityFill = 'url(#poche-insulation)';
  // Left exterior
  let walls = '';
  const wallBodyTopY = toYAbove(topOfWall + story0Floor);
  const wallBodyBottomY = toYAbove(story0Floor);
  walls += `<rect x="${wallLeft - wt / 2}" y="${wallBodyTopY}" width="${wt}" height="${wallBodyBottomY - wallBodyTopY}" fill="${studCavityFill}" stroke="#111" stroke-width="2"/>`;
  // Stud marks (vertical)
  const studSpacingPx = (16 / 12) * PX_PER_FT;
  for (let y = wallBodyTopY + 4; y < wallBodyBottomY - 4; y += 14) {
    walls += `<line x1="${wallLeft - wt / 2}" y1="${y}" x2="${wallLeft + wt / 2}" y2="${y}" stroke="#6a4a24" stroke-width="0.4"/>`;
  }
  // Right exterior
  walls += `<rect x="${wallRight - wt / 2}" y="${wallBodyTopY}" width="${wt}" height="${wallBodyBottomY - wallBodyTopY}" fill="${studCavityFill}" stroke="#111" stroke-width="2"/>`;
  for (let y = wallBodyTopY + 4; y < wallBodyBottomY - 4; y += 14) {
    walls += `<line x1="${wallRight - wt / 2}" y1="${y}" x2="${wallRight + wt / 2}" y2="${y}" stroke="#6a4a24" stroke-width="0.4"/>`;
  }

  // Interior drywall liners
  walls += `<rect x="${wallLeft + wt / 2 - 2}" y="${wallBodyTopY}" width="2" height="${wallBodyBottomY - wallBodyTopY}" fill="url(#poche-drywall)" stroke="#777" stroke-width="0.4"/>`;
  walls += `<rect x="${wallRight - wt / 2}" y="${wallBodyTopY}" width="2" height="${wallBodyBottomY - wallBodyTopY}" fill="url(#poche-drywall)" stroke="#777" stroke-width="0.4"/>`;

  // ── Rooms (text labels within interior space) ──
  let roomLabels = '';
  for (const r of params.rooms ?? []) {
    const rx = toX(r.x) + (r.width * PX_PER_FT) / 2;
    const ry = toYAbove(
      floorOffsets[r.storyIndex] +
        (r.ceilingHeight ?? params.stories[r.storyIndex].height) / 2,
    );
    roomLabels += `<text x="${rx}" y="${ry}" text-anchor="middle" font-family="Arial" font-size="11" font-weight="500" fill="#333">${r.name.toUpperCase()}</text>`;
    // Ceiling-height label
    roomLabels += `<text x="${rx}" y="${ry + 14}" text-anchor="middle" font-family="Arial" font-size="8" fill="#888">CEIL ${fmtFt(r.ceilingHeight ?? params.stories[r.storyIndex].height - 0.83)}</text>`;
  }

  // ── Openings in elevation inside the section (doors/windows in interior walls or visible past cut) ──
  let openings = '';
  for (const op of params.openings ?? []) {
    const ox = toX(op.x);
    const ow = op.width * PX_PER_FT;
    const storyFloor = floorOffsets[op.storyIndex];
    const oyBottom =
      op.type === 'window'
        ? toYAbove(storyFloor + (op.sill ?? 3))
        : toYAbove(storyFloor);
    const oyTop = toYAbove(storyFloor + op.height + (op.sill ?? 0));
    if (op.type === 'door' || op.type === 'passage') {
      openings += `<rect x="${ox}" y="${oyTop}" width="${ow}" height="${oyBottom - oyTop}" fill="white" stroke="#444" stroke-width="1.2" stroke-dasharray="3,2"/>`;
      openings += `<text x="${ox + ow / 2}" y="${oyBottom - 4}" text-anchor="middle" font-family="Arial" font-size="8" fill="#777">${op.label ?? 'DOOR'}</text>`;
    } else {
      openings += `<rect x="${ox}" y="${oyTop}" width="${ow}" height="${oyBottom - oyTop}" fill="#e4eef4" stroke="#4a7a9a" stroke-width="1" stroke-dasharray="3,2"/>`;
      openings += `<text x="${ox + ow / 2}" y="${oyBottom - 4}" text-anchor="middle" font-family="Arial" font-size="8" fill="#4a7a9a">${op.label ?? 'WIN'}</text>`;
    }
  }

  // ── Roof framing ──
  let roofGfx = '';
  const apexX = wallLeft + wallW / 2;
  const apexY = toYAbove(topOfWall + roofRise + story0Floor);
  const eaveY = toYAbove(topOfWall + story0Floor);
  const ohX = (roof.overhang ?? 1) * PX_PER_FT;

  if (roof.framing === 'rafters' || roof.framing === 'cathedral') {
    // Roof sheathing
    roofGfx += `<polygon points="${wallLeft - ohX},${eaveY + 4} ${apexX},${apexY - 4} ${wallRight + ohX},${eaveY + 4} ${apexX},${apexY + 2}" fill="url(#poche-wood-section)" stroke="#222" stroke-width="1.2"/>`;
    // Rafters — draw line every N feet along roof slope
    const memberDepth = ((roof.memberDepth ?? 10) / 12) * PX_PER_FT;
    const spacing = ((roof.memberSpacing ?? 16) / 12) * PX_PER_FT;
    // Left slope
    const leftSlopeLen = Math.hypot(apexX - (wallLeft - ohX), apexY - eaveY);
    const leftSteps = Math.floor(leftSlopeLen / spacing);
    for (let i = 0; i <= leftSteps; i++) {
      const t = i / leftSteps;
      const px = wallLeft - ohX + t * (apexX - (wallLeft - ohX));
      const py = eaveY + 4 + t * (apexY - 4 - (eaveY + 4));
      roofGfx += `<circle cx="${px}" cy="${py + memberDepth / 2}" r="2" fill="#8a6a3a" stroke="#4a2a10" stroke-width="0.4"/>`;
    }
    // Right slope
    for (let i = 0; i <= leftSteps; i++) {
      const t = i / leftSteps;
      const px = apexX + t * (wallRight + ohX - apexX);
      const py = apexY - 4 + t * (eaveY + 4 - (apexY - 4));
      roofGfx += `<circle cx="${px}" cy="${py + memberDepth / 2}" r="2" fill="#8a6a3a" stroke="#4a2a10" stroke-width="0.4"/>`;
    }
    // Ridge beam
    const ridgeBeamDepth = ((roof.ridgeBeamDepth ?? 12) / 12) * PX_PER_FT;
    roofGfx += `<rect x="${apexX - 3}" y="${apexY}" width="6" height="${ridgeBeamDepth}" fill="url(#poche-wood-section)" stroke="#111" stroke-width="0.8"/>`;
    // Ceiling joists / attic
    if (roof.framing !== 'cathedral') {
      roofGfx += `<rect x="${wallLeft + wt / 2}" y="${eaveY - (10 / 12) * PX_PER_FT}" width="${wallW - wt}" height="${(10 / 12) * PX_PER_FT}" fill="url(#poche-insulation)" stroke="#444" stroke-width="0.6"/>`;
    }
  } else if (roof.framing === 'trusses') {
    // Roof sheathing outline
    roofGfx += `<polygon points="${wallLeft - ohX},${eaveY + 4} ${apexX},${apexY - 4} ${wallRight + ohX},${eaveY + 4}" fill="url(#poche-wood-section)" stroke="#222" stroke-width="1.2"/>`;
    // Truss webs — show top + bottom chord + webs
    const chordInset = 6;
    roofGfx += `<line x1="${wallLeft + wt / 2}" y1="${eaveY - chordInset}" x2="${wallRight - wt / 2}" y2="${eaveY - chordInset}" stroke="#8a6a3a" stroke-width="2"/>`;
    roofGfx += `<line x1="${wallLeft - ohX + 4}" y1="${eaveY + 6}" x2="${apexX}" y2="${apexY + 4}" stroke="#8a6a3a" stroke-width="2"/>`;
    roofGfx += `<line x1="${apexX}" y1="${apexY + 4}" x2="${wallRight + ohX - 4}" y2="${eaveY + 6}" stroke="#8a6a3a" stroke-width="2"/>`;
    // Webs
    const webCount = 4;
    for (let i = 1; i < webCount; i++) {
      const frac = i / webCount;
      const xL = wallLeft + wt / 2 + frac * (wallW - wt) * 0.5;
      const yL = eaveY - chordInset;
      const xT = wallLeft - ohX + frac * (apexX - (wallLeft - ohX));
      const yT = eaveY + 6 + frac * (apexY + 4 - (eaveY + 6));
      roofGfx += `<line x1="${xL}" y1="${yL}" x2="${xT}" y2="${yT}" stroke="#8a6a3a" stroke-width="1.2"/>`;
      // Mirror on right
      const xL2 = wallRight - wt / 2 - frac * (wallW - wt) * 0.5;
      const xT2 = wallRight + ohX - frac * (wallRight + ohX - apexX);
      roofGfx += `<line x1="${xL2}" y1="${yL}" x2="${xT2}" y2="${yT}" stroke="#8a6a3a" stroke-width="1.2"/>`;
    }
  } else {
    // flat-joists
    roofGfx += `<rect x="${wallLeft - ohX}" y="${eaveY - 8}" width="${wallW + 2 * ohX}" height="${((roof.memberDepth ?? 10) / 12) * PX_PER_FT + 6}" fill="url(#poche-wood-section)" stroke="#111" stroke-width="1"/>`;
  }

  // Fascia line
  roofGfx += `<line x1="${wallLeft - ohX}" y1="${eaveY + 4}" x2="${wallLeft}" y2="${eaveY}" stroke="#111" stroke-width="1.2"/>`;
  roofGfx += `<line x1="${wallRight + ohX}" y1="${eaveY + 4}" x2="${wallRight}" y2="${eaveY}" stroke="#111" stroke-width="1.2"/>`;

  // ── Grade line (heavy) ──
  const gradeLine = `<line x1="0" y1="${gradeY}" x2="${svgW}" y2="${gradeY}" stroke="#111" stroke-width="2.5"/>`;

  // ── Dimensions ──
  let dims = '';
  if (params.showDimensions !== false) {
    // Overall height (right side, outer)
    const outerDimX = wallRight + 60;
    const topDimY = apexY;
    const bottomDimY = toYBelow(fnd.footingDepth + 0.5);
    dims += `<line x1="${outerDimX}" y1="${topDimY}" x2="${outerDimX}" y2="${bottomDimY}" stroke="#111" stroke-width="0.8"/>`;
    dims += archTick(outerDimX, topDimY, true);
    dims += archTick(outerDimX, bottomDimY, true);
    dims += `<text x="${outerDimX + 16}" y="${(topDimY + bottomDimY) / 2}" font-family="Arial" font-size="10" fill="#111" text-anchor="middle" transform="rotate(90,${outerDimX + 16},${(topDimY + bottomDimY) / 2})">${fmtFt(topOfWall + roofRise + story0Floor + fnd.footingDepth + 0.5)} OVERALL</text>`;

    // Inner chain (right side, closer) — each story + roof rise + below-grade
    const innerDimX = wallRight + 16;
    // Below-grade (footing depth)
    let yA = toYBelow(fnd.footingDepth + 0.5);
    let yB = gradeY;
    dims += `<line x1="${innerDimX}" y1="${yA}" x2="${innerDimX}" y2="${yB}" stroke="#111" stroke-width="0.8"/>`;
    dims += archTick(innerDimX, yA, true);
    dims += archTick(innerDimX, yB, true);
    dims += `<text x="${innerDimX - 5}" y="${(yA + yB) / 2 + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#111">${fmtFt(fnd.footingDepth + 0.5)}</text>`;
    // grade → floor 1
    yA = gradeY;
    yB = toYAbove(story0Floor);
    if (Math.abs(yA - yB) > 6) {
      dims += `<line x1="${innerDimX}" y1="${yA}" x2="${innerDimX}" y2="${yB}" stroke="#111" stroke-width="0.8"/>`;
      dims += archTick(innerDimX, yB, true);
      dims += `<text x="${innerDimX - 5}" y="${(yA + yB) / 2 + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#111">${fmtFt(story0Floor)}</text>`;
    }
    // each story
    for (let i = 0; i < params.stories.length; i++) {
      const st = params.stories[i];
      yA = toYAbove(floorOffsets[i]);
      yB = toYAbove(ceilingOfStory(i));
      dims += `<line x1="${innerDimX}" y1="${yA}" x2="${innerDimX}" y2="${yB}" stroke="#111" stroke-width="0.8"/>`;
      dims += archTick(innerDimX, yB, true);
      dims += `<text x="${innerDimX - 5}" y="${(yA + yB) / 2 + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#111">${fmtFt(st.height)}</text>`;
    }
    // roof rise
    yA = toYAbove(topOfWall + story0Floor);
    yB = toYAbove(topOfWall + roofRise + story0Floor);
    dims += `<line x1="${innerDimX}" y1="${yA}" x2="${innerDimX}" y2="${yB}" stroke="#111" stroke-width="0.8"/>`;
    dims += archTick(innerDimX, yB, true);
    dims += `<text x="${innerDimX - 5}" y="${(yA + yB) / 2 + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#111">${fmtFt(roofRise)}</text>`;

    // Width at top
    const widthY = M_TOP - 20;
    dims += `<line x1="${wallLeft}" y1="${widthY}" x2="${wallRight}" y2="${widthY}" stroke="#111" stroke-width="0.8"/>`;
    dims += archTick(wallLeft, widthY);
    dims += archTick(wallRight, widthY);
    dims += `<text x="${apexX}" y="${widthY - 4}" text-anchor="middle" font-family="Arial" font-size="10" fill="#111">${fmtFt(params.width)}</text>`;
  }

  // ── Material callouts (lines pointing to construction elements) ──
  let callouts = '';
  if (params.showMaterialCallouts !== false) {
    const calls: Array<{
      x: number;
      y: number;
      text: string;
      tx: number;
      ty: number;
    }> = [
      {
        x: wallLeft + wt / 2,
        y: wallBodyTopY + 30,
        text: '2x6 STUD WALL @ 16" O.C.\nW/ R-21 BATT INSUL.',
        tx: wallLeft - 90,
        ty: wallBodyTopY + 20,
      },
      {
        x: wallLeft - wt / 2 - 3,
        y: toYBelow(fnd.footingDepth / 2),
        text: `${fmtFt(fnd.footingWidth)} x ${fmtFt(fnd.footingDepth)}\nCONC. FTG.`,
        tx: wallLeft - 110,
        ty: toYBelow(fnd.footingDepth / 2),
      },
      {
        x: apexX,
        y: apexY + 10,
        text:
          roof.framing === 'trusses'
            ? 'PREFAB TRUSS\n@ 24" O.C.'
            : `2x${roof.memberDepth ?? 10} RAFTERS\n@ ${roof.memberSpacing ?? 16}" O.C.`,
        tx: apexX + 140,
        ty: apexY + 24,
      },
    ];
    for (const c of calls) {
      callouts += `<line x1="${c.x}" y1="${c.y}" x2="${c.tx}" y2="${c.ty}" stroke="#555" stroke-width="0.6"/>`;
      callouts += `<circle cx="${c.x}" cy="${c.y}" r="2" fill="#c94a4a"/>`;
      const lines = c.text.split('\n');
      const textAnchor = c.tx < c.x ? 'end' : 'start';
      lines.forEach((line, i) => {
        callouts += `<text x="${c.tx}" y="${c.ty + i * 10}" text-anchor="${textAnchor}" font-family="Arial" font-size="8" fill="#333">${line}</text>`;
      });
    }
  }

  // ── Level labels ──
  let levels = '';
  if (params.showLabels !== false) {
    const lx = wallLeft - 24;
    const levelsToShow: Array<{ y: number; t: string }> = [
      { y: gradeY, t: 'GRADE' },
      ...params.stories.map((_, i) => ({
        y: toYAbove(floorOffsets[i]),
        t: params.stories[i].label ?? `FF ${i + 1}`,
      })),
      { y: toYAbove(topOfWall + story0Floor), t: 'T.O. PLATE' },
      { y: apexY, t: 'RIDGE' },
      { y: toYBelow(fnd.footingDepth + 0.5), t: 'T.O. FTG.' },
    ];
    for (const l of levelsToShow) {
      levels += `<line x1="${lx - 24}" y1="${l.y}" x2="${lx}" y2="${l.y}" stroke="#111" stroke-width="0.6" stroke-dasharray="4,2"/>`;
      levels += `<text x="${lx - 26}" y="${l.y + 3}" text-anchor="end" font-family="Arial" font-size="8" fill="#111" font-style="italic">${l.t}</text>`;
    }
  }

  // ── Title block ──
  const tbY = svgH - M_BOTTOM + 25;
  const tbH = 90;
  const tbX = 10;
  const tbW = svgW - 20;
  const titleBlock = `<g>
    <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="white" stroke="#111" stroke-width="1.5"/>
    <line x1="${tbX}" y1="${tbY + 28}" x2="${tbX + tbW}" y2="${tbY + 28}" stroke="#111" stroke-width="0.8"/>
    <line x1="${tbX + tbW * 0.55}" y1="${tbY}" x2="${tbX + tbW * 0.55}" y2="${tbY + tbH}" stroke="#111" stroke-width="0.8"/>
    <text x="${tbX + 10}" y="${tbY + 20}" font-family="Arial" font-size="15" font-weight="700" fill="#111">${params.title.toUpperCase()}</text>
    ${params.cutLineLabel ? `<text x="${tbX + tbW * 0.55 - 10}" y="${tbY + 20}" text-anchor="end" font-family="Arial" font-size="14" font-weight="700" fill="#c94a4a">SECTION ${params.cutLineLabel}</text>` : ''}
    <text x="${tbX + 10}" y="${tbY + 45}" font-family="Arial" font-size="9" fill="#555">PROJECT</text>
    <text x="${tbX + 80}" y="${tbY + 45}" font-family="Arial" font-size="10" font-weight="500" fill="#111">${params.projectName ?? 'TSA CAD ARCHITECTURE'}</text>
    <text x="${tbX + 10}" y="${tbY + 62}" font-family="Arial" font-size="9" fill="#555">DRAWN BY</text>
    <text x="${tbX + 80}" y="${tbY + 62}" font-family="Arial" font-size="10" fill="#111">${params.drawnBy ?? '—'}</text>
    <text x="${tbX + 10}" y="${tbY + 78}" font-family="Arial" font-size="9" fill="#555">DATE</text>
    <text x="${tbX + 80}" y="${tbY + 78}" font-family="Arial" font-size="10" fill="#111">${params.date ?? new Date().toISOString().slice(0, 10)}</text>
    <text x="${tbX + tbW * 0.55 + 10}" y="${tbY + 45}" font-family="Arial" font-size="9" fill="#555">SCALE</text>
    <text x="${tbX + tbW * 0.55 + 80}" y="${tbY + 45}" font-family="Arial" font-size="10" font-weight="500" fill="#111">${scale}</text>
    <text x="${tbX + tbW * 0.55 + 10}" y="${tbY + 62}" font-family="Arial" font-size="9" fill="#555">DIRECTION</text>
    <text x="${tbX + tbW * 0.55 + 80}" y="${tbY + 62}" font-family="Arial" font-size="10" fill="#111">${params.direction.toUpperCase()}</text>
    <text x="${tbX + tbW * 0.55 + 10}" y="${tbY + 78}" font-family="Arial" font-size="9" fill="#555">SHEET</text>
    <text x="${tbX + tbW * 0.55 + 80}" y="${tbY + 78}" font-family="Arial" font-size="10" font-weight="700" fill="#111">${params.sheetNumber ?? 'A-301'}</text>
  </g>`;

  const defs = `<defs>
    ${pochePatterns()}
    <marker id="section-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#c94a4a"/>
    </marker>
  </defs>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
  ${defs}
  ${bg}
  ${sky}
  ${earth}
  ${foundation}
  ${slab}
  ${floors}
  ${walls}
  ${roofGfx}
  ${openings}
  ${roomLabels}
  ${gradeLine}
  ${dims}
  ${levels}
  ${callouts}
  ${titleBlock}
</svg>`;
}
