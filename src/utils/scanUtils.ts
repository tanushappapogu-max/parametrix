import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export interface ScanBoundingBox {
  x: number;
  y: number;
  z: number;
}

export type ScanAxis = 'x' | 'y' | 'z';

export type ScanFileExt = 'stl' | 'obj' | 'ply';

/**
 * Check whether a file is a supported scan format.
 */
export function isValidScanFile(file: File): boolean {
  return getScanFileExtension(file) !== null;
}

/**
 * Return the lowercase extension if it is a supported scan format; otherwise null.
 */
export function getScanFileExtension(file: File): ScanFileExt | null {
  const ext = file.name.toLowerCase().split('.').pop();
  if (ext === 'stl' || ext === 'obj' || ext === 'ply')
    return ext as ScanFileExt;
  return null;
}

/**
 * Parse a scan file (STL, OBJ, or PLY) and return a merged BufferGeometry.
 * Throws with a user-friendly message on failure.
 */
export async function parseScanFile(file: File): Promise<THREE.BufferGeometry> {
  const ext = getScanFileExtension(file);
  if (!ext) throw new Error('Unsupported file format');

  try {
    if (ext === 'obj') return await parseOBJ(file);
    if (ext === 'ply') return parsePLY(await file.arrayBuffer());
    return parseSTL(await file.arrayBuffer());
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? err.message
        : 'Could not read scan file. Try exporting as STL.',
    );
  }
}

// ---------- internal parsers ----------

function parseSTL(buffer: ArrayBuffer): THREE.BufferGeometry {
  const loader = new STLLoader();
  const geo = loader.parse(buffer);
  geo.computeVertexNormals();
  return geo;
}

async function parseOBJ(file: File): Promise<THREE.BufferGeometry> {
  const text = await file.text();
  const loader = new OBJLoader();
  const group = loader.parse(text);

  const geometries: THREE.BufferGeometry[] = [];
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      // Update world matrix so matrix is available
      mesh.updateWorldMatrix(true, false);
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      geometries.push(geo);
    }
  });

  if (geometries.length === 0) throw new Error('No meshes found in OBJ file');

  const merged =
    geometries.length === 1
      ? geometries[0]
      : BufferGeometryUtils.mergeGeometries(geometries, false);

  if (!merged) throw new Error('Failed to merge OBJ geometries');

  merged.computeVertexNormals();
  return merged;
}

function parsePLY(buffer: ArrayBuffer): THREE.BufferGeometry {
  const loader = new PLYLoader();
  const geo = loader.parse(buffer);
  geo.computeVertexNormals();
  return geo;
}

// ---------- bounding box ----------

/**
 * Extract the raw bounding box size from a geometry.
 * Returns null when the geometry appears empty (all zero dimensions).
 */
export function extractBoundingBox(
  geometry: THREE.BufferGeometry,
): ScanBoundingBox | null {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const size = new THREE.Vector3();
  box.getSize(size);

  if (size.x === 0 && size.y === 0 && size.z === 0) return null;

  return { x: size.x, y: size.y, z: size.z };
}

// ---------- calibration ----------

/**
 * Convert raw scan units to real-world mm.
 *
 * @param rawBbox       Raw bounding box in scan units
 * @param axis          The axis the user measured ('x' | 'y' | 'z')
 * @param measurementMm Real-world size of that axis in millimetres
 * @returns             Calibrated bounding box in mm (2-decimal precision)
 */
export function calibrate(
  rawBbox: ScanBoundingBox,
  axis: ScanAxis,
  measurementMm: number,
): ScanBoundingBox {
  if (measurementMm <= 0) throw new Error('Measurement must be greater than 0');
  const rawValue = rawBbox[axis];
  if (rawValue === 0)
    throw new Error(
      `Bounding box has zero size on the ${axis.toUpperCase()} axis`,
    );

  const factor = measurementMm / rawValue;
  const round2 = (v: number) => Math.round(v * 100) / 100;
  return {
    x: round2(rawBbox.x * factor),
    y: round2(rawBbox.y * factor),
    z: round2(rawBbox.z * factor),
  };
}

/**
 * Compute minimum exterior shell dimensions given calibrated interior bbox and wall thickness.
 * Floor is shared (no Z offset at bottom).
 */
export function getExteriorDimensions(
  calibratedBbox: ScanBoundingBox,
  wallThickness: number,
): ScanBoundingBox {
  return {
    x: calibratedBbox.x + wallThickness * 2,
    y: calibratedBbox.y + wallThickness * 2,
    z: calibratedBbox.z + wallThickness,
  };
}

/**
 * Translate a geometry so its bounding-box centre sits at the origin.
 * Mutates the geometry in place and returns the centre that was removed.
 */
export function centerGeometry(geometry: THREE.BufferGeometry): THREE.Vector3 {
  geometry.computeBoundingBox();
  const centre = new THREE.Vector3();
  geometry.boundingBox!.getCenter(centre);
  geometry.translate(-centre.x, -centre.y, -centre.z);
  return centre;
}
