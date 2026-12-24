import { Database } from 'sql.js';
import {
  AquaLogState,
  BackupInspection,
  DatabaseRecordCounts,
  DatabaseStats,
} from '../types/aqualog';
import { INITIAL_STATE } from '../data/seedData';
import {
  base64ToUint8,
  getMetaValue,
  getSqlInstance,
  LEGACY_JSON_STORAGE_KEY,
  saveDatabaseToLocalStorage,
  SQLITE_STORAGE_KEY,
  verifySqliteTables,
} from './core';
import { isValidCoreStateObject, normalizeState } from './normalizer';
import { readAllState, writeAllState } from './stateIO';
import { createSchema, seedMissingRegistries } from './schema';

const MAX_BACKUP_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

function getRecordCounts(state: AquaLogState): DatabaseRecordCounts {
  return {
    aquariums: state.aquariums.length,
    routines: state.routines.length,
    measurements: state.measurements.length,
    inhabitants: state.inhabitants.length,
  };
}

export function getDatabaseStats(
  db: Database,
  state?: AquaLogState,
  knownSizeBytes?: number
): DatabaseStats {
  const sizeBytes =
    typeof knownSizeBytes === 'number' ? knownSizeBytes : db.export().byteLength;
  const resolvedState = state ?? readAllState(db);
  return {
    storageKey: SQLITE_STORAGE_KEY,
    sizeBytes,
    lastSavedAt: getMetaValue(db, 'last_saved_at'),
    counts: getRecordCounts(resolvedState),
  };
}

function loadLegacyJsonState(): AquaLogState | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_JSON_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isValidCoreStateObject(parsed) && parsed.aquariums.length > 0) {
      return normalizeState(parsed);
    }
    return null;
  } catch {
    return null;
  }
}

export async function initDatabase(): Promise<{
  db: Database;
  state: AquaLogState;
  stats: DatabaseStats;
}> {
  const SQL = await getSqlInstance();
  const stored = window.localStorage.getItem(SQLITE_STORAGE_KEY);

  if (stored) {
    let candidate: Database | null = null;
    try {
      const bytes = base64ToUint8(stored);
      candidate = new SQL.Database(bytes);
      verifySqliteTables(candidate);
      createSchema(candidate);
      const migrated = seedMissingRegistries(candidate);
      let savedSizeBytes: number | undefined;
      if (migrated) {
        savedSizeBytes = saveDatabaseToLocalStorage(candidate).sizeBytes;
      }
      const state = readAllState(candidate);
      const stats = getDatabaseStats(candidate, state, savedSizeBytes);
      return { db: candidate, state, stats };
    } catch (err) {
      candidate?.close();
      const detail = err instanceof Error ? ` (${err.message})` : '';
      throw new Error(
        `Os dados salvos localmente não puderam ser abertos com segurança${detail}. Para evitar perda acidental, o banco não foi sobrescrito automaticamente.`
      );
    }
  }

  const freshDb = new SQL.Database();
  createSchema(freshDb);
  const legacy = loadLegacyJsonState();
  writeAllState(freshDb, legacy ?? INITIAL_STATE);
  const { sizeBytes } = saveDatabaseToLocalStorage(freshDb);
  const state = readAllState(freshDb);
  const stats = getDatabaseStats(freshDb, state, sizeBytes);
  return { db: freshDb, state, stats };
}

export async function resetLocalStorageAndInitSeed(): Promise<{
  db: Database;
  state: AquaLogState;
  stats: DatabaseStats;
}> {
  const SQL = await getSqlInstance();
  const db = new SQL.Database();
  createSchema(db);
  writeAllState(db, INITIAL_STATE);
  const { sizeBytes } = saveDatabaseToLocalStorage(db);
  const state = readAllState(db);
  const stats = getDatabaseStats(db, state, sizeBytes);
  return { db, state, stats };
}

export function exportDatabaseAsSqlite(db: Database): Uint8Array {
  return db.export();
}

export function exportDatabaseAsJson(db: Database): string {
  const state = readAllState(db);
  const payload = {
    format: 'aqualog-backup',
    version: 2,
    engine: 'sqlite-sqljs',
    exportedAt: new Date().toISOString(),
    counts: getRecordCounts(state),
    data: state,
  };
  return JSON.stringify(payload, null, 2);
}

export async function inspectBackupFile(file: File): Promise<BackupInspection> {
  if (file.size > MAX_BACKUP_FILE_BYTES) {
    throw new Error('O arquivo de backup excede o limite máximo permitido (25 MB).');
  }

  const lower = file.name.toLowerCase();
  const isSqlite =
    lower.endsWith('.sqlite') || lower.endsWith('.db') || lower.endsWith('.sqlite3');
  const isJson = lower.endsWith('.json');

  if (isSqlite) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.byteLength < 100) {
      throw new Error('O arquivo SQLite selecionado está vazio ou corrompido.');
    }
    const headerText = new TextDecoder().decode(bytes.subarray(0, 15));
    if (headerText !== 'SQLite format 3') {
      throw new Error('O arquivo selecionado não é um banco SQLite válido.');
    }

    const SQL = await getSqlInstance();
    const tempDb = new SQL.Database(bytes);
    try {
      verifySqliteTables(tempDb);
      // Apply schema and column migrations before reading older v1 backups
      createSchema(tempDb);
      seedMissingRegistries(tempDb);
      const state = readAllState(tempDb);
      const exportedAt = getMetaValue(tempDb, 'last_saved_at');
      return {
        format: 'sqlite',
        fileName: file.name,
        fileSizeBytes: file.size,
        exportedAt,
        counts: getRecordCounts(state),
        state,
        rawSqliteBytes: bytes,
      };
    } finally {
      tempDb.close();
    }
  }

  if (isJson) {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Não foi possível ler o JSON. Verifique se o arquivo está íntegro.');
    }

    let stateCandidate: unknown = parsed;
    let exportedAt: string | null = null;

    if (
      parsed &&
      typeof parsed === 'object' &&
      'data' in parsed &&
      isValidCoreStateObject((parsed as { data: unknown }).data)
    ) {
      const wrapped = parsed as { data: AquaLogState; exportedAt?: unknown };
      stateCandidate = wrapped.data;
      exportedAt = typeof wrapped.exportedAt === 'string' ? wrapped.exportedAt : null;
    }

    if (!isValidCoreStateObject(stateCandidate)) {
      throw new Error(
        'Estrutura JSON inválida. Selecione um backup gerado pelo AquaLog (.json).'
      );
    }

    const normalized = normalizeState(stateCandidate);
    return {
      format: 'json',
      fileName: file.name,
      fileSizeBytes: file.size,
      exportedAt,
      counts: getRecordCounts(normalized),
      state: normalized,
    };
  }

  throw new Error('Formato não suportado. Selecione um arquivo .json ou .sqlite.');
}

export async function createDatabaseFromSqliteBytes(bytes: Uint8Array): Promise<Database> {
  const SQL = await getSqlInstance();
  const nextDb = new SQL.Database(bytes);
  verifySqliteTables(nextDb);
  createSchema(nextDb);
  seedMissingRegistries(nextDb);
  return nextDb;
}

export function resetDatabaseToSeed(db: Database): void {
  writeAllState(db, INITIAL_STATE);
}
