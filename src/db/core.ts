import initSqlJs, { Database, SqlJsStatic } from 'sql.js';

export const SQLITE_STORAGE_KEY = 'aqualog_sqlite_db_v1';
export const LEGACY_JSON_STORAGE_KEY = 'aqualog_state_v1';

const REQUIRED_TABLES = [
  'aquariums',
  'routines',
  'measurements',
  'inhabitants',
] as const;

export type AllowedTable =
  | 'aquariums'
  | 'routines'
  | 'measurements'
  | 'inhabitants'
  | 'tank_styles'
  | 'parameter_templates'
  | 'units'
  | 'routine_categories'
  | 'routine_templates';

let sqlInstancePromise: Promise<SqlJsStatic> | null = null;

export function getSqlInstance(): Promise<SqlJsStatic> {
  if (!sqlInstancePromise) {
    sqlInstancePromise = initSqlJs({
      locateFile: () => `${import.meta.env.BASE_URL}sql-wasm.wasm`,
    });
  }
  return sqlInstancePromise;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode(...slice));
  }
  return window.btoa(chunks.join(''));
}

export function base64ToUint8(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function setMetaValue(db: Database, key: string, value: string): void {
  db.run(
    `INSERT INTO meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}

export function getMetaValue(db: Database, key: string): string | null {
  const stmt = db.prepare('SELECT value FROM meta WHERE key = ? LIMIT 1');
  try {
    stmt.bind([key]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      return typeof row.value === 'string' ? row.value : null;
    }
    return null;
  } finally {
    stmt.free();
  }
}

export function tableExists(db: Database, name: AllowedTable): boolean {
  const stmt = db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1"
  );
  try {
    stmt.bind([name]);
    return stmt.step();
  } finally {
    stmt.free();
  }
}

export function tableCount(db: Database, table: AllowedTable): number {
  const stmt = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`);
  try {
    stmt.step();
    const row = stmt.getAsObject();
    return Number(row.cnt) || 0;
  } finally {
    stmt.free();
  }
}

export function getSortOrderById(db: Database, table: AllowedTable, id: string): number {
  const stmt = db.prepare(`SELECT sort_order FROM ${table} WHERE id = ? LIMIT 1`);
  try {
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      if (typeof row.sort_order === 'number') return row.sort_order;
    }
    return 0;
  } finally {
    stmt.free();
  }
}

export function nextSortOrder(
  db: Database,
  table: AllowedTable,
  atStart = false
): number {
  const fn: 'MIN' | 'MAX' = atStart ? 'MIN' : 'MAX';
  const stmt = db.prepare(`SELECT ${fn}(sort_order) AS val FROM ${table}`);
  try {
    stmt.step();
    const row = stmt.getAsObject();
    const val = typeof row.val === 'number' ? row.val : 0;
    return atStart ? val - 1 : val + 1;
  } finally {
    stmt.free();
  }
}

export function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function verifySqliteTables(db: Database): void {
  const existing = new Set<string>();
  const stmt = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'");
  try {
    while (stmt.step()) {
      const row = stmt.getAsObject();
      if (typeof row.name === 'string') existing.add(row.name);
    }
  } finally {
    stmt.free();
  }
  const missing = REQUIRED_TABLES.filter((table) => !existing.has(table));
  if (missing.length > 0) {
    throw new Error(
      `O arquivo SQLite não possui as tabelas do AquaLog (${missing.join(', ')}).`
    );
  }
}

export function saveDatabaseToLocalStorage(db: Database): {
  sizeBytes: number;
  lastSavedAt: string;
} {
  const lastSavedAt = new Date().toISOString();
  setMetaValue(db, 'last_saved_at', lastSavedAt);
  const exported = db.export();
  const base64 = uint8ToBase64(exported);
  try {
    window.localStorage.setItem(SQLITE_STORAGE_KEY, base64);
  } catch {
    throw new Error(
      'Armazenamento local cheio. Exporte um backup e remova fotos muito grandes para liberar espaço.'
    );
  }
  return { sizeBytes: exported.byteLength, lastSavedAt };
}
