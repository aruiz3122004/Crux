import type { AppPreferences, PuzzleProgress, StoredAppState } from '../types/crossword';
import { createDefaultState, loadAppState, saveAppState } from '../utils/storage';

const DB_NAME = 'crux_nosql_db';
const DB_VERSION = 1;
const STORE_PROGRESS = 'progress';
const STORE_PREFS = 'preferences';
const PREFS_DOC_ID = 'user_prefs';

interface PrefsDocument extends AppPreferences {
  id: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

/**
 * Opens (or creates if missing) the local browser IndexedDB NoSQL document database.
 */
export function openNoSqlDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDBAvailable()) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
          const progressStore = db.createObjectStore(STORE_PROGRESS, { keyPath: 'puzzleId' });
          progressStore.createIndex('by_updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_PREFS)) {
          db.createObjectStore(STORE_PREFS, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

function putDocument<T>(db: IDBDatabase, storeName: string, doc: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(doc);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Loads full player state from the local IndexedDB NoSQL database.
 * Automatically migrates legacy localStorage data into IndexedDB if the DB is freshly created.
 */
export async function hydrateFromNoSqlDb(): Promise<StoredAppState> {
  const cached = loadAppState();
  const db = await openNoSqlDb();
  if (!db) return cached;

  try {
    const [progressDocs, prefDocs] = await Promise.all([
      readAllFromStore<PuzzleProgress>(db, STORE_PROGRESS),
      readAllFromStore<PrefsDocument>(db, STORE_PREFS),
    ]);

    const hasDbData = progressDocs.length > 0 || prefDocs.length > 0;

    // First-time migration from localStorage into NoSQL IndexedDB
    if (!hasDbData && (Object.keys(cached.progress).length > 0 || cached.preferences.lastPuzzleId)) {
      await putDocument<PrefsDocument>(db, STORE_PREFS, {
        id: PREFS_DOC_ID,
        ...cached.preferences,
      });
      for (const prog of Object.values(cached.progress)) {
        await putDocument<PuzzleProgress>(db, STORE_PROGRESS, prog);
      }
      return cached;
    }

    if (!hasDbData) {
      const def = createDefaultState();
      await putDocument<PrefsDocument>(db, STORE_PREFS, {
        id: PREFS_DOC_ID,
        ...def.preferences,
      });
      return def;
    }

    const prefDoc = prefDocs.find((p) => p.id === PREFS_DOC_ID);
    const progressMap: Record<string, PuzzleProgress> = {};
    for (const doc of progressDocs) {
      if (doc && typeof doc.puzzleId === 'string') {
        progressMap[doc.puzzleId] = doc;
      }
    }

    const hydrated: StoredAppState = {
      version: 2,
      preferences: prefDoc
        ? {
            language: prefDoc.language === 'en' ? 'en' : 'es',
            darkMode: Boolean(prefDoc.darkMode),
            soundEnabled: prefDoc.soundEnabled !== undefined ? Boolean(prefDoc.soundEnabled) : true,
            lastPuzzleId: typeof prefDoc.lastPuzzleId === 'string' ? prefDoc.lastPuzzleId : null,
          }
        : cached.preferences,
      progress: progressMap,
    };

    // Keep synchronous mirror in sync for instant first paint
    saveAppState(hydrated);
    return hydrated;
  } catch {
    return cached;
  }
}

export async function upsertProgressDoc(doc: PuzzleProgress): Promise<void> {
  const db = await openNoSqlDb();
  if (!db) return;
  try {
    await putDocument<PuzzleProgress>(db, STORE_PROGRESS, doc);
  } catch {
    // Fallback mirror in localStorage already saved synchronously
  }
}

export async function upsertPreferencesDoc(prefs: AppPreferences): Promise<void> {
  const db = await openNoSqlDb();
  if (!db) return;
  try {
    await putDocument<PrefsDocument>(db, STORE_PREFS, {
      id: PREFS_DOC_ID,
      ...prefs,
    });
  } catch {
    // Fallback mirror in localStorage already saved synchronously
  }
}
