# CADAM — TSA CAD Architecture Feature Map

One-page reference for the 2-minute judge interview.
**Bring this as hard-copy printed reference (allowed under Reg A.5).**

---

## THE TOOL

**CADAM** — an architectural CAD system built on OpenSCAD WASM + a custom 81-module
`architecture_parts.scad` library, with a dedicated _offline Competition Mode_ that
produces a full 9-sheet drawing set (site → foundation → plan → elevations → sections
→ wall-section detail → 3D massing). No internet, no GenAI — everything deterministic.

---

## CAD FUNCTIONS (rubric column 1)

| Function                         | What it does                                                                                                                                                                              | Where it lives                                                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Parametric geometry**          | 81 reusable OpenSCAD modules (walls, doors, windows, stairs, roofs, columns, furniture). Change one parameter → whole model updates.                                                      | `public/libraries/architecture_parts.scad`                                     |
| **Layer management**             | AIA CAD Layer Guidelines — `A-WALL`, `A-DOOR`, `A-GLAZ`, `A-ANNO-DIMS`, `A-ANNO-SYMB`, `A-ANNO-TTLB`, `E-POWR`, `E-LITE`, `P-FIXT`, `M-HVAC`. Toggle visibility / lock / color per layer. | `src/competition/model/layers.ts`, `LayerPanel.tsx`                            |
| **Symbolic dimensioning**        | Dims reference primitive vertices (`{primitiveId, anchor:'start'}`), not coordinates. Move a wall → dim updates automatically.                                                            | `src/competition/model/dimensions.ts`                                          |
| **Snapping engine**              | Endpoint / midpoint / perpendicular / intersection snaps with visual snap markers. Ortho-lock (shift).                                                                                    | `src/competition/tools/snap.ts`                                                |
| **Orthographic view generation** | Camera projection of 3D geometry onto N/S/E/W cameras with silhouette-edge detection. Produces true vector elevations.                                                                    | `supabase/functions/chat/elevationGenerator.ts` (LLM mode) + offline projector |
| **Section cut-plane**            | `THREE.Plane` + localClippingEnabled. Triangles crossing the plane → closed polygons → solid poché.                                                                                       | `sectionGenerator.ts`                                                          |
| **Hatching / poché**             | SVG `<pattern>` library: brick, concrete, CMU, wood-grain, insulation-batt, rigid-insulation, gypsum, sheathing, earth, gravel, shingles, metal.                                          | `detailGenerator.ts`, `floor-plan walls`                                       |
| **Multi-sheet paper-space**      | ANSI/Architectural sheet sizes (ARCH-D 24×36 default). Each drawing lives on its own sheet. Title block on every sheet.                                                                   | `src/competition/model/sheetSizes.ts`                                          |
| **Checkpoint / autosave**        | IndexedDB — manual named checkpoints with thumbnails + rolling 30-entry autosave + "Last Known Good" panic restore. Offline.                                                              | `src/competition/persistence/checkpointDb.ts`                                  |
| **Export pipeline**              | SVG per sheet → multi-page PDF (`pdf-lib`, bundled) → optional DXF for interview polish.                                                                                                  | `src/competition/export/`                                                      |
| **Offline-first architecture**   | Service worker precaches OpenSCAD WASM, HDR env map, fonts, symbol SVGs. Zero network after first load.                                                                                   | `public/competition-sw.js`                                                     |

---

## CAD FEATURES (rubric column 2)

| Feature                                                                                                                                                                              | Covered by                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| **Site plan (A-101)** — property lines dashed, 25ft front setback, 10ft side setbacks, driveway, scale bar, north arrow                                                              | `create_site_plan` tool   |
| **Foundation plan (A-102)** — concrete poché walls, dashed-hidden footings, piers with labels, optional structural column grid (A-B-C / 1-2-3 bubbles)                               | `create_foundation_plan`  |
| **Floor plan (A-103)** — 3'-6" cut plane, door-swing arcs, window mullions, wall poché, sq-ft room labels, section cut markers A-A / B-B, full MEP symbol set, legend                | `create_floor_plan`       |
| **Reflected ceiling plan** — ceiling lights + HVAC registers on E-LITE / M-HVAC layers                                                                                               | Via layer toggle of A-103 |
| **Elevations N/S/E/W (A-201–A-204)** — roof with pitch, siding hatch (brick/wood-lap/stucco/vinyl/stone), openings aligned to floor plan, grade line + foundation, story-height dims | `create_elevation` ×4     |
| **Building sections A-A / B-B (A-301, A-302)** — foundation footings, floor joists, wall assembly, roof framing (trusses/rafters/cathedral), material callouts                       | `create_section` ×2       |
| **Wall section detail (A-401)** — every assembly layer labeled + hatched with leader lines and individual thicknesses. Footing detail option.                                        | `create_detail`           |
| **Door/window schedule (A-501)** — auto-generated table from primitive list                                                                                                          | Offline mode schedule     |
| **3D isometric** — OpenSCAD parametric model, one distinct color per architectural part                                                                                              | `build_parametric_model`  |

---

## SCALE NOTATION & STANDARDS (rubric: Scale + Appropriate Standards)

- **Scales used:** 1/16″ = 1′-0″ (site), 1/4″ = 1′-0″ (plans/elevations), 1/2″ = 1′-0″ (sections), 1-1/2″ = 1′-0″ (wall details)
- **Scale bar** on every plan sheet, positioned above title block
- **Imperial units** throughout — feet-and-inches format (`12'-6"`), never decimal
- **Title block** on every sheet (bottom strip per ANSI): project / sheet / scale / date / student ID. Never personal names (TSA rule E).
- **Line weights** (AIA): 0.50mm cut lines / 0.35mm visible silhouette / 0.25mm feature / 0.18mm hidden-dashed
- **Layer naming** follows AIA CAD Layer Guidelines

---

## INTERVIEW SCRIPT (2-minute rehearsal)

Practice this flow:

1. **"Walk me through your process."**
   → "I start with the site plan to set context, then foundation, then floor plan.
   Every drawing cross-references the next — the A-A cut on my floor plan literally matches
   the A-A section view. I built this whole thing around AIA layer standards..."

2. **"How did you set scale?"**
   → "Each sheet has its own paper-space scale — 1/16″ for site, 1/4″ for plans,
   1-1/2″ for wall details. I include a scale bar and scale notation in every title block."

3. **"Explain your layer strategy."**
   → "AIA CAD Layer Guidelines. A-WALL for architectural walls, A-ANNO-DIMS for dimensions,
   E-POWR/E-LITE for electrical, P-FIXT for plumbing, M-HVAC for mechanical. Toggling the
   lighting layer converts the floor plan into a reflected ceiling plan."

4. **"What snap modes did you use?"**
   → "Endpoint, midpoint, perpendicular, intersection. Shift for ortho-lock. Ctrl for the
   snap override. Walls always join at vertex intersections so dims stay symbolic."

5. **"How did you generate the elevations?"**
   → "The 3D model runs through a camera-projection step — for each view direction I project
   every triangle onto the camera plane and run silhouette-edge detection. Output is true
   vector SVG with AIA line weights."

6. **"How is it offline?"**
   → "Service worker precaches the OpenSCAD WASM, all architecture modules, the HDR
   environment map, fonts, and symbol library on first load. After that zero network.
   IndexedDB stores checkpoints + autosaves locally."

---

## CROSS-REFERENCES VERIFY (judges check this)

- Section marker "A-A" on floor plan → matches section drawing "A-A"
- Opening positions on elevations → match door/window positions on floor plan
- Detail callout "1 / A-401" on section → matches wall section on A-401
- Room sq-ft on plan → sums to total square footage in title block / schedule
- Foundation walls on A-102 → align with exterior walls on A-103

---

## SAFETY NET

If anything goes wrong during the competition:

- **App-level:** IndexedDB "Restore Last Known Good" panic button
- **File-level:** `git checkout tsa-baseline-backup` restores known-good repo
- **Whole-app:** `git reset --hard tsa-baseline-v99` resets to the pre-work baseline
