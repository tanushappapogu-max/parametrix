// IndexedDB checkpoint store for offline Competition Mode.
//
// Two concurrent rings:
//   - "autosave"  : rolling last-30 autosaves (every save replaces a slot)
//   - "checkpoint": named manual snapshots kept until deleted
//   - "panic"     : a single always-overwritten "last known good" record
//
// All operations are Promise-based; DB open is lazy + cached. No network,
// no external deps — pure browser IndexedDB.

import type { CompetitionDocument } from '../model/document';

const DB_NAME = 'cadam-competition';
const DB_VERSION = 1;
const STORE = 'checkpoints';
const AUTOSAVE_MAX = 30;

export type CheckpointKind = 'autosave' | 'checkpoint' | 'panic';

export interface CheckpointRecord {
  id: string; // uuid
  kind: CheckpointKind;
  name: string;
  createdAt: string;
  doc: CompetitionDocument;
  thumbnailSvg?: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('kind', 'kind', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => void) {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        fn(t.objectStore(STORE));
        t.oncomplete = () => resolve();
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}

function genId(): string {
  // Avoid crypto.randomUUID dependency on older browsers.
  return 'cp_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function listCheckpoints(): Promise<CheckpointRecord[]> {
  const db = await openDb();
  return new Promise<CheckpointRecord[]>((resolve, reject) => {
    const t = db.transaction(STORE, 'readonly');
    const req = t.objectStore(STORE).getAll();
    req.onsuccess = () =>
      resolve(
        ((req.result as CheckpointRecord[]) ?? []).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
      );
    req.onerror = () => reject(req.error);
  });
}

export async function saveCheckpoint(
  name: string,
  doc: CompetitionDocument,
  thumbnailSvg?: string,
): Promise<CheckpointRecord> {
  const rec: CheckpointRecord = {
    id: genId(),
    kind: 'checkpoint',
    name,
    createdAt: new Date().toISOString(),
    doc,
    thumbnailSvg,
  };
  await tx('readwrite', (s) => {
    s.put(rec);
  });
  return rec;
}

export async function saveAutosave(
  doc: CompetitionDocument,
  thumbnailSvg?: string,
): Promise<CheckpointRecord> {
  const rec: CheckpointRecord = {
    id: genId(),
    kind: 'autosave',
    name: 'Autosave',
    createdAt: new Date().toISOString(),
    doc,
    thumbnailSvg,
  };
  await tx('readwrite', (s) => {
    s.put(rec);
  });
  // Trim to AUTOSAVE_MAX
  const all = await listCheckpoints();
  const autos = all.filter((r) => r.kind === 'autosave');
  if (autos.length > AUTOSAVE_MAX) {
    const excess = autos
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(0, autos.length - AUTOSAVE_MAX);
    await tx('readwrite', (s) => {
      for (const e of excess) s.delete(e.id);
    });
  }
  return rec;
}

export async function savePanic(doc: CompetitionDocument): Promise<void> {
  const all = await listCheckpoints();
  const existing = all.find((r) => r.kind === 'panic');
  const rec: CheckpointRecord = {
    id: existing?.id ?? 'panic_last_known_good',
    kind: 'panic',
    name: 'Last Known Good',
    createdAt: new Date().toISOString(),
    doc,
  };
  await tx('readwrite', (s) => {
    s.put(rec);
  });
}

export async function loadPanic(): Promise<CheckpointRecord | null> {
  const all = await listCheckpoints();
  return all.find((r) => r.kind === 'panic') ?? null;
}

export async function loadCheckpoint(
  id: string,
): Promise<CheckpointRecord | null> {
  const db = await openDb();
  return new Promise<CheckpointRecord | null>((resolve, reject) => {
    const t = db.transaction(STORE, 'readonly');
    const req = t.objectStore(STORE).get(id);
    req.onsuccess = () =>
      resolve((req.result as CheckpointRecord | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCheckpoint(id: string): Promise<void> {
  await tx('readwrite', (s) => {
    s.delete(id);
  });
}

export async function isStorageAvailable(): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false;
  try {
    await openDb();
    return true;
  } catch {
    return false;
  }
}
