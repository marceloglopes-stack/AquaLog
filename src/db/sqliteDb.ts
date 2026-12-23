import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import {
  AquaLogState,
  Aquarium,
  BackupInspection,
  DatabaseRecordCounts,
  DatabaseStats,
  InhabitantRecord,
  MeasurementRecord,
  ParameterConfig,
  ParameterTemplateRecord,
  RoutineCategoryRecord,
  RoutineRecord,
  RoutineTemplateRecord,
  TankSpec,
  TankStyleRecord,
  UnitRecord,
  WaterTypeFilter,
  WeekdayShort,
} from '../types/aqualog';
import { INITIAL_STATE, resolveAquariumImageUrl } from '../data/seedData';

export const SQLITE_STORAGE_KEY = 'aqualog_sqlite_db_v1';
const LEGACY_JSON_STORAGE_KEY = 'aqualog_state_v1';
const REQUIRED_TABLES = ['aquariums', 'routines', 'measurements', 'inhabitants'] as const;

let sqlInstancePromise: Promise<SqlJsStatic> | null = null;

function getSqlInstance(): Promise<SqlJsStatic> {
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

function base64ToUint8(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function createSchema(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS aquariums (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      water_type TEXT NOT NULL,
      subtype TEXT NOT NULL,
      volume_liters INTEGER NOT NULL,
      setup_date TEXT NOT NULL,
      setup_date_short TEXT NOT NULL,
      image_url TEXT,
      subtitle TEXT NOT NULL,
      next_routine_hint TEXT NOT NULL,
      status_label TEXT NOT NULL,
      status_tone TEXT NOT NULL,
      key_specs_json TEXT NOT NULL,
      primary_metric_names_json TEXT NOT NULL,
      parameters_desc TEXT NOT NULL,
      alert_out_of_range INTEGER NOT NULL,
      parameters_json TEXT NOT NULL,
      bioload_label TEXT,
      bioload_value TEXT,
      bioload_status TEXT,
      advanced_targets_json TEXT
    );

    CREATE TABLE IF NOT EXISTS routines (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      tank_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      frequency TEXT NOT NULL,
      days_json TEXT NOT NULL,
      detail TEXT NOT NULL,
      notes TEXT,
      status TEXT NOT NULL,
      start_date TEXT,
      specific_dates_json TEXT,
      completed_dates_json TEXT
    );

    CREATE TABLE IF NOT EXISTS measurements (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      tank_id TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      notes TEXT NOT NULL,
      values_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inhabitants (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      tank_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      scientific_or_position TEXT NOT NULL,
      qty_or_tag TEXT NOT NULL,
      badge_text TEXT NOT NULL,
      badge_tone TEXT NOT NULL,
      specs_text TEXT NOT NULL,
      status_or_date TEXT NOT NULL,
      status_tone TEXT,
      icon_tone TEXT,
      count_numeric INTEGER
    );

    CREATE TABLE IF NOT EXISTS tank_styles (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      value TEXT NOT NULL,
      label TEXT NOT NULL,
      water_type TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS parameter_templates (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      label TEXT NOT NULL,
      unit TEXT NOT NULL,
      water_type TEXT NOT NULL,
      target TEXT NOT NULL,
      min_val REAL,
      max_val REAL,
      is_primary INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS units (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      symbol TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routine_categories (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      code TEXT NOT NULL,
      label TEXT NOT NULL,
      label_saltwater TEXT,
      icon_key TEXT NOT NULL,
      tone TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routine_templates (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      title TEXT NOT NULL,
      category_code TEXT NOT NULL,
      water_type TEXT NOT NULL,
      frequency TEXT NOT NULL,
      default_detail TEXT NOT NULL,
      default_notes TEXT NOT NULL
    );
  `);
}

function setMetaValue(db: Database, key: string, value: string): void {
  db.run(
    `INSERT INTO meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}

function getMetaValue(db: Database, key: string): string | null {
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

function tableCount(db: Database, table: string): number {
  const stmt = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`);
  try {
    stmt.step();
    const row = stmt.getAsObject();
    return Number(row.cnt) || 0;
  } finally {
    stmt.free();
  }
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isValidCoreStateObject(value: unknown): value is Partial<AquaLogState> & {
  aquariums: Aquarium[];
  routines: RoutineRecord[];
  measurements: MeasurementRecord[];
  inhabitants: InhabitantRecord[];
} {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    Array.isArray(candidate.aquariums) &&
    Array.isArray(candidate.routines) &&
    Array.isArray(candidate.measurements) &&
    Array.isArray(candidate.inhabitants)
  );
}

function normalizeState(raw: Partial<AquaLogState> & {
  aquariums: Aquarium[];
  routines: RoutineRecord[];
  measurements: MeasurementRecord[];
  inhabitants: InhabitantRecord[];
}): AquaLogState {
  return {
    aquariums: raw.aquariums.map((tank) => ({
      ...tank,
      imageUrl: resolveAquariumImageUrl(tank.imageUrl),
    })),
    routines: raw.routines.map((r) => ({
      ...r,
      frequency:
        (r.frequency as string) === 'A cada 3 dias' ? 'Customizada' : r.frequency,
      startDate:
        typeof r.startDate === 'string' && r.startDate
          ? r.startDate
          : undefined,
    })),
    measurements: raw.measurements,
    inhabitants: raw.inhabitants,
    tankStyles:
      Array.isArray(raw.tankStyles) && raw.tankStyles.length > 0
        ? raw.tankStyles
        : INITIAL_STATE.tankStyles,
    parameterTemplates:
      Array.isArray(raw.parameterTemplates) && raw.parameterTemplates.length > 0
        ? raw.parameterTemplates
        : INITIAL_STATE.parameterTemplates,
    units:
      Array.isArray(raw.units) && raw.units.length > 0 ? raw.units : INITIAL_STATE.units,
    routineCategories:
      Array.isArray(raw.routineCategories) && raw.routineCategories.length > 0
        ? raw.routineCategories.map((cat) => ({
            ...cat,
            tone: (cat.tone as string) === 'secondary' ? 'amber' : cat.tone,
          }))
        : INITIAL_STATE.routineCategories,
    routineTemplates:
      Array.isArray(raw.routineTemplates) && raw.routineTemplates.length > 0
        ? raw.routineTemplates.map((tpl) => ({
            ...tpl,
            frequency:
              (tpl.frequency as string) === 'A cada 3 dias'
                ? 'Customizada'
                : tpl.frequency,
          }))
        : INITIAL_STATE.routineTemplates,
  };
}

function insertAquariumRow(db: Database, aquarium: Aquarium, sortOrder: number): void {
  db.run(
    `INSERT INTO aquariums (
      id, sort_order, name, short_name, water_type, subtype, volume_liters,
      setup_date, setup_date_short, image_url, subtitle, next_routine_hint,
      status_label, status_tone, key_specs_json, primary_metric_names_json,
      parameters_desc, alert_out_of_range, parameters_json,
      bioload_label, bioload_value, bioload_status, advanced_targets_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sort_order = excluded.sort_order,
      name = excluded.name,
      short_name = excluded.short_name,
      water_type = excluded.water_type,
      subtype = excluded.subtype,
      volume_liters = excluded.volume_liters,
      setup_date = excluded.setup_date,
      setup_date_short = excluded.setup_date_short,
      image_url = excluded.image_url,
      subtitle = excluded.subtitle,
      next_routine_hint = excluded.next_routine_hint,
      status_label = excluded.status_label,
      status_tone = excluded.status_tone,
      key_specs_json = excluded.key_specs_json,
      primary_metric_names_json = excluded.primary_metric_names_json,
      parameters_desc = excluded.parameters_desc,
      alert_out_of_range = excluded.alert_out_of_range,
      parameters_json = excluded.parameters_json,
      bioload_label = excluded.bioload_label,
      bioload_value = excluded.bioload_value,
      bioload_status = excluded.bioload_status,
      advanced_targets_json = excluded.advanced_targets_json`,
    [
      aquarium.id,
      sortOrder,
      aquarium.name,
      aquarium.shortName,
      aquarium.waterType,
      aquarium.subtype,
      aquarium.volumeLiters,
      aquarium.setupDate,
      aquarium.setupDateShort,
      aquarium.imageUrl ?? null,
      aquarium.subtitle,
      aquarium.nextRoutineHint,
      aquarium.statusLabel,
      aquarium.statusTone,
      JSON.stringify(aquarium.keySpecs),
      JSON.stringify(aquarium.primaryMetricNames),
      aquarium.parametersDesc,
      aquarium.alertOutOfRange ? 1 : 0,
      JSON.stringify(aquarium.parameters),
      aquarium.bioloadLabel ?? null,
      aquarium.bioloadValue ?? null,
      aquarium.bioloadStatus ?? null,
      aquarium.advancedTargets ? JSON.stringify(aquarium.advancedTargets) : null,
    ]
  );
}

function insertRoutineRow(db: Database, routine: RoutineRecord, sortOrder: number): void {
  db.run(
    `INSERT INTO routines (
      id, sort_order, tank_id, title, category, frequency, days_json,
      detail, notes, status, start_date, specific_dates_json, completed_dates_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sort_order = excluded.sort_order,
      tank_id = excluded.tank_id,
      title = excluded.title,
      category = excluded.category,
      frequency = excluded.frequency,
      days_json = excluded.days_json,
      detail = excluded.detail,
      notes = excluded.notes,
      status = excluded.status,
      start_date = excluded.start_date,
      specific_dates_json = excluded.specific_dates_json,
      completed_dates_json = excluded.completed_dates_json`,
    [
      routine.id,
      sortOrder,
      routine.tankId,
      routine.title,
      routine.category,
      routine.frequency,
      JSON.stringify(routine.days || []),
      routine.detail || '',
      routine.notes ?? null,
      routine.status,
      routine.startDate ?? null,
      routine.specificDates ? JSON.stringify(routine.specificDates) : null,
      routine.completedDates ? JSON.stringify(routine.completedDates) : null,
    ]
  );
}

function insertMeasurementRow(
  db: Database,
  measurement: MeasurementRecord,
  sortOrder: number
): void {
  db.run(
    `INSERT INTO measurements (
      id, sort_order, tank_id, date, time, notes, values_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sort_order = excluded.sort_order,
      tank_id = excluded.tank_id,
      date = excluded.date,
      time = excluded.time,
      notes = excluded.notes,
      values_json = excluded.values_json`,
    [
      measurement.id,
      sortOrder,
      measurement.tankId,
      measurement.date,
      measurement.time,
      measurement.notes || '',
      JSON.stringify(measurement.values || {}),
    ]
  );
}

function insertInhabitantRow(db: Database, item: InhabitantRecord, sortOrder: number): void {
  db.run(
    `INSERT INTO inhabitants (
      id, sort_order, tank_id, kind, name, scientific_or_position, qty_or_tag,
      badge_text, badge_tone, specs_text, status_or_date,
      status_tone, icon_tone, count_numeric
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sort_order = excluded.sort_order,
      tank_id = excluded.tank_id,
      kind = excluded.kind,
      name = excluded.name,
      scientific_or_position = excluded.scientific_or_position,
      qty_or_tag = excluded.qty_or_tag,
      badge_text = excluded.badge_text,
      badge_tone = excluded.badge_tone,
      specs_text = excluded.specs_text,
      status_or_date = excluded.status_or_date,
      status_tone = excluded.status_tone,
      icon_tone = excluded.icon_tone,
      count_numeric = excluded.count_numeric`,
    [
      item.id,
      sortOrder,
      item.tankId,
      item.kind,
      item.name,
      item.scientificOrPosition,
      item.qtyOrTag,
      item.badgeText,
      item.badgeTone,
      item.specsText,
      item.statusOrDate,
      item.statusTone ?? null,
      item.iconTone ?? null,
      typeof item.countNumeric === 'number' ? item.countNumeric : null,
    ]
  );
}

function insertTankStyleRow(db: Database, item: TankStyleRecord, sortOrder: number): void {
  db.run(
    `INSERT INTO tank_styles (id, sort_order, value, label, water_type, description)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       sort_order = excluded.sort_order,
       value = excluded.value,
       label = excluded.label,
       water_type = excluded.water_type,
       description = excluded.description`,
    [item.id, sortOrder, item.value, item.label, item.waterType, item.description ?? null]
  );
}

function insertParameterTemplateRow(
  db: Database,
  item: ParameterTemplateRecord,
  sortOrder: number
): void {
  db.run(
    `INSERT INTO parameter_templates (
      id, sort_order, name, label, unit, water_type, target, min_val, max_val, is_primary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sort_order = excluded.sort_order,
      name = excluded.name,
      label = excluded.label,
      unit = excluded.unit,
      water_type = excluded.water_type,
      target = excluded.target,
      min_val = excluded.min_val,
      max_val = excluded.max_val,
      is_primary = excluded.is_primary`,
    [
      item.id,
      sortOrder,
      item.name,
      item.label,
      item.unit || '',
      item.waterType,
      item.target,
      typeof item.min === 'number' ? item.min : null,
      typeof item.max === 'number' ? item.max : null,
      item.isPrimary ? 1 : 0,
    ]
  );
}

function insertUnitRow(db: Database, item: UnitRecord, sortOrder: number): void {
  db.run(
    `INSERT INTO units (id, sort_order, symbol, name, category)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       sort_order = excluded.sort_order,
       symbol = excluded.symbol,
       name = excluded.name,
       category = excluded.category`,
    [item.id, sortOrder, item.symbol, item.name, item.category]
  );
}

function insertRoutineCategoryRow(
  db: Database,
  item: RoutineCategoryRecord,
  sortOrder: number
): void {
  db.run(
    `INSERT INTO routine_categories (
      id, sort_order, code, label, label_saltwater, icon_key, tone
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sort_order = excluded.sort_order,
      code = excluded.code,
      label = excluded.label,
      label_saltwater = excluded.label_saltwater,
      icon_key = excluded.icon_key,
      tone = excluded.tone`,
    [
      item.id,
      sortOrder,
      item.code,
      item.label,
      item.labelSaltwater ?? null,
      item.iconKey,
      item.tone,
    ]
  );
}

function insertRoutineTemplateRow(
  db: Database,
  item: RoutineTemplateRecord,
  sortOrder: number
): void {
  db.run(
    `INSERT INTO routine_templates (
      id, sort_order, title, category_code, water_type, frequency, default_detail, default_notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sort_order = excluded.sort_order,
      title = excluded.title,
      category_code = excluded.category_code,
      water_type = excluded.water_type,
      frequency = excluded.frequency,
      default_detail = excluded.default_detail,
      default_notes = excluded.default_notes`,
    [
      item.id,
      sortOrder,
      item.title,
      item.categoryCode,
      item.waterType,
      item.frequency,
      item.defaultDetail || '',
      item.defaultNotes || '',
    ]
  );
}

function seedMissingRegistries(db: Database): boolean {
  let changed = false;
  if (tableCount(db, 'tank_styles') === 0) {
    INITIAL_STATE.tankStyles.forEach((item, idx) => insertTankStyleRow(db, item, idx));
    changed = true;
  }
  if (tableCount(db, 'parameter_templates') === 0) {
    INITIAL_STATE.parameterTemplates.forEach((item, idx) =>
      insertParameterTemplateRow(db, item, idx)
    );
    changed = true;
  }
  if (tableCount(db, 'units') === 0) {
    INITIAL_STATE.units.forEach((item, idx) => insertUnitRow(db, item, idx));
    changed = true;
  }
  if (tableCount(db, 'routine_categories') === 0) {
    INITIAL_STATE.routineCategories.forEach((item, idx) =>
      insertRoutineCategoryRow(db, item, idx)
    );
    changed = true;
  } else {
    const legacy = db.exec(
      "SELECT COUNT(*) FROM routine_categories WHERE tone = 'secondary'"
    );
    const legacyCount = Number(legacy[0]?.values?.[0]?.[0] ?? 0);
    if (legacyCount > 0) {
      db.run("UPDATE routine_categories SET tone = 'amber' WHERE tone = 'secondary'");
      changed = true;
    }
  }
  if (tableCount(db, 'routine_templates') === 0) {
    INITIAL_STATE.routineTemplates.forEach((item, idx) =>
      insertRoutineTemplateRow(db, item, idx)
    );
    changed = true;
  } else {
    const legacyTpl = db.exec(
      "SELECT COUNT(*) FROM routine_templates WHERE frequency = 'A cada 3 dias'"
    );
    if (Number(legacyTpl[0]?.values?.[0]?.[0] ?? 0) > 0) {
      db.run(
        "UPDATE routine_templates SET frequency = 'Customizada' WHERE frequency = 'A cada 3 dias'"
      );
      changed = true;
    }
  }
  const colsInfo = db.exec('PRAGMA table_info(routines)');
  const hasStartDateCol = Boolean(
    colsInfo[0]?.values?.some((row) => String(row[1]) === 'start_date')
  );
  if (!hasStartDateCol) {
    db.run('ALTER TABLE routines ADD COLUMN start_date TEXT');
    changed = true;
  }
  const legacyRoutine = db.exec(
    "SELECT COUNT(*) FROM routines WHERE frequency = 'A cada 3 dias'"
  );
  if (Number(legacyRoutine[0]?.values?.[0]?.[0] ?? 0) > 0) {
    db.run("UPDATE routines SET frequency = 'Customizada' WHERE frequency = 'A cada 3 dias'");
    changed = true;
  }
  return changed;
}

function getSortOrderById(db: Database, table: string, id: string): number {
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

function nextSortOrder(db: Database, table: string, atStart = false): number {
  const fn = atStart ? 'MIN' : 'MAX';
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

export function writeAllState(db: Database, state: AquaLogState): void {
  const normalized = normalizeState(state);
  db.run('BEGIN TRANSACTION');
  try {
    db.run('DELETE FROM aquariums');
    db.run('DELETE FROM routines');
    db.run('DELETE FROM measurements');
    db.run('DELETE FROM inhabitants');
    db.run('DELETE FROM tank_styles');
    db.run('DELETE FROM parameter_templates');
    db.run('DELETE FROM units');
    db.run('DELETE FROM routine_categories');
    db.run('DELETE FROM routine_templates');

    normalized.aquariums.forEach((tank, idx) => insertAquariumRow(db, tank, idx));
    normalized.routines.forEach((routine, idx) => insertRoutineRow(db, routine, idx));
    normalized.measurements.forEach((measurement, idx) =>
      insertMeasurementRow(db, measurement, idx)
    );
    normalized.inhabitants.forEach((item, idx) => insertInhabitantRow(db, item, idx));
    normalized.tankStyles.forEach((item, idx) => insertTankStyleRow(db, item, idx));
    normalized.parameterTemplates.forEach((item, idx) =>
      insertParameterTemplateRow(db, item, idx)
    );
    normalized.units.forEach((item, idx) => insertUnitRow(db, item, idx));
    normalized.routineCategories.forEach((item, idx) =>
      insertRoutineCategoryRow(db, item, idx)
    );
    normalized.routineTemplates.forEach((item, idx) =>
      insertRoutineTemplateRow(db, item, idx)
    );

    setMetaValue(db, 'schema_version', '2');
    setMetaValue(db, 'last_saved_at', new Date().toISOString());
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

function tableExists(db: Database, name: string): boolean {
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

export function readAllState(db: Database): AquaLogState {
  const aquariums: Aquarium[] = [];
  const aqStmt = db.prepare('SELECT * FROM aquariums ORDER BY sort_order ASC, id ASC');
  try {
    while (aqStmt.step()) {
      const r = aqStmt.getAsObject();
      aquariums.push({
        id: String(r.id),
        name: String(r.name),
        shortName: String(r.short_name),
        waterType: r.water_type === 'saltwater' ? 'saltwater' : 'freshwater',
        subtype: String(r.subtype),
        volumeLiters: Number(r.volume_liters),
        setupDate: String(r.setup_date),
        setupDateShort: String(r.setup_date_short),
        imageUrl: typeof r.image_url === 'string' ? r.image_url : undefined,
        subtitle: String(r.subtitle),
        nextRoutineHint: String(r.next_routine_hint),
        statusLabel: String(r.status_label),
        statusTone: r.status_tone === 'warning' ? 'warning' : 'success',
        keySpecs: safeJsonParse<TankSpec[]>(r.key_specs_json, []),
        primaryMetricNames: safeJsonParse<string[]>(r.primary_metric_names_json, []),
        parametersDesc: String(r.parameters_desc),
        alertOutOfRange: Boolean(r.alert_out_of_range),
        parameters: safeJsonParse<ParameterConfig[]>(r.parameters_json, []),
        bioloadLabel: typeof r.bioload_label === 'string' ? r.bioload_label : undefined,
        bioloadValue: typeof r.bioload_value === 'string' ? r.bioload_value : undefined,
        bioloadStatus: typeof r.bioload_status === 'string' ? r.bioload_status : undefined,
        advancedTargets:
          typeof r.advanced_targets_json === 'string'
            ? safeJsonParse<Record<string, string>>(r.advanced_targets_json, {})
            : undefined,
      });
    }
  } finally {
    aqStmt.free();
  }

  const routines: RoutineRecord[] = [];
  const rStmt = db.prepare('SELECT * FROM routines ORDER BY sort_order ASC, id ASC');
  try {
    while (rStmt.step()) {
      const r = rStmt.getAsObject();
      routines.push({
        id: String(r.id),
        tankId: String(r.tank_id),
        title: String(r.title),
        category: String(r.category),
        frequency: r.frequency as RoutineRecord['frequency'],
        days: safeJsonParse<WeekdayShort[]>(r.days_json, []),
        detail: String(r.detail ?? ''),
        notes: typeof r.notes === 'string' ? r.notes : undefined,
        status: r.status as RoutineRecord['status'],
        startDate: typeof r.start_date === 'string' && r.start_date ? r.start_date : undefined,
        specificDates:
          typeof r.specific_dates_json === 'string'
            ? safeJsonParse<string[]>(r.specific_dates_json, [])
            : undefined,
        completedDates:
          typeof r.completed_dates_json === 'string'
            ? safeJsonParse<string[]>(r.completed_dates_json, [])
            : undefined,
      });
    }
  } finally {
    rStmt.free();
  }

  const measurements: MeasurementRecord[] = [];
  const mStmt = db.prepare('SELECT * FROM measurements ORDER BY sort_order ASC, id ASC');
  try {
    while (mStmt.step()) {
      const r = mStmt.getAsObject();
      measurements.push({
        id: String(r.id),
        tankId: String(r.tank_id),
        date: String(r.date),
        time: String(r.time),
        notes: String(r.notes ?? ''),
        values: safeJsonParse<Record<string, string>>(r.values_json, {}),
      });
    }
  } finally {
    mStmt.free();
  }

  const inhabitants: InhabitantRecord[] = [];
  const iStmt = db.prepare('SELECT * FROM inhabitants ORDER BY sort_order ASC, id ASC');
  try {
    while (iStmt.step()) {
      const r = iStmt.getAsObject();
      inhabitants.push({
        id: String(r.id),
        tankId: String(r.tank_id),
        kind: r.kind as InhabitantRecord['kind'],
        name: String(r.name),
        scientificOrPosition: String(r.scientific_or_position),
        qtyOrTag: String(r.qty_or_tag),
        badgeText: String(r.badge_text),
        badgeTone: r.badge_tone as InhabitantRecord['badgeTone'],
        specsText: String(r.specs_text),
        statusOrDate: String(r.status_or_date),
        statusTone:
          typeof r.status_tone === 'string'
            ? (r.status_tone as InhabitantRecord['statusTone'])
            : undefined,
        iconTone:
          typeof r.icon_tone === 'string'
            ? (r.icon_tone as InhabitantRecord['iconTone'])
            : undefined,
        countNumeric:
          typeof r.count_numeric === 'number' ? r.count_numeric : undefined,
      });
    }
  } finally {
    iStmt.free();
  }

  const tankStyles: TankStyleRecord[] = [];
  if (tableExists(db, 'tank_styles')) {
    const stmt = db.prepare('SELECT * FROM tank_styles ORDER BY sort_order ASC, label ASC');
    try {
      while (stmt.step()) {
        const r = stmt.getAsObject();
        tankStyles.push({
          id: String(r.id),
          value: String(r.value),
          label: String(r.label),
          waterType: r.water_type === 'saltwater' ? 'saltwater' : 'freshwater',
          description: typeof r.description === 'string' ? r.description : undefined,
        });
      }
    } finally {
      stmt.free();
    }
  }

  const parameterTemplates: ParameterTemplateRecord[] = [];
  if (tableExists(db, 'parameter_templates')) {
    const stmt = db.prepare(
      'SELECT * FROM parameter_templates ORDER BY sort_order ASC, label ASC'
    );
    try {
      while (stmt.step()) {
        const r = stmt.getAsObject();
        const wt = String(r.water_type);
        parameterTemplates.push({
          id: String(r.id),
          name: String(r.name),
          label: String(r.label),
          unit: String(r.unit ?? ''),
          waterType: (wt === 'saltwater' || wt === 'both' ? wt : 'freshwater') as WaterTypeFilter,
          target: String(r.target ?? ''),
          min: typeof r.min_val === 'number' ? r.min_val : undefined,
          max: typeof r.max_val === 'number' ? r.max_val : undefined,
          isPrimary: Boolean(r.is_primary),
        });
      }
    } finally {
      stmt.free();
    }
  }

  const units: UnitRecord[] = [];
  if (tableExists(db, 'units')) {
    const stmt = db.prepare('SELECT * FROM units ORDER BY sort_order ASC, symbol ASC');
    try {
      while (stmt.step()) {
        const r = stmt.getAsObject();
        const cat = String(r.category);
        units.push({
          id: String(r.id),
          symbol: String(r.symbol),
          name: String(r.name),
          category:
            cat === 'dosagem' || cat === 'geral' ? cat : 'parametro',
        });
      }
    } finally {
      stmt.free();
    }
  }

  const routineCategories: RoutineCategoryRecord[] = [];
  if (tableExists(db, 'routine_categories')) {
    const stmt = db.prepare(
      'SELECT * FROM routine_categories ORDER BY sort_order ASC, label ASC'
    );
    try {
      while (stmt.step()) {
        const r = stmt.getAsObject();
        routineCategories.push({
          id: String(r.id),
          code: String(r.code),
          label: String(r.label),
          labelSaltwater:
            typeof r.label_saltwater === 'string' ? r.label_saltwater : undefined,
          iconKey: r.icon_key as RoutineCategoryRecord['iconKey'],
          tone:
            r.tone === 'secondary'
              ? 'amber'
              : (r.tone as RoutineCategoryRecord['tone']),
        });
      }
    } finally {
      stmt.free();
    }
  }

  const routineTemplates: RoutineTemplateRecord[] = [];
  if (tableExists(db, 'routine_templates')) {
    const stmt = db.prepare(
      'SELECT * FROM routine_templates ORDER BY sort_order ASC, title ASC'
    );
    try {
      while (stmt.step()) {
        const r = stmt.getAsObject();
        const wt = String(r.water_type);
        routineTemplates.push({
          id: String(r.id),
          title: String(r.title),
          categoryCode: String(r.category_code),
          waterType: (wt === 'saltwater' || wt === 'both' ? wt : 'freshwater') as WaterTypeFilter,
          frequency: r.frequency as RoutineTemplateRecord['frequency'],
          defaultDetail: String(r.default_detail ?? ''),
          defaultNotes: String(r.default_notes ?? ''),
        });
      }
    } finally {
      stmt.free();
    }
  }

  return normalizeState({
    aquariums,
    routines,
    measurements,
    inhabitants,
    tankStyles,
    parameterTemplates,
    units,
    routineCategories,
    routineTemplates,
  });
}

function getRecordCounts(state: AquaLogState): DatabaseRecordCounts {
  return {
    aquariums: state.aquariums.length,
    routines: state.routines.length,
    measurements: state.measurements.length,
    inhabitants: state.inhabitants.length,
  };
}

function verifySqliteTables(db: Database): void {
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

export function getDatabaseStats(db: Database, state?: AquaLogState): DatabaseStats {
  const exported = db.export();
  const resolvedState = state ?? readAllState(db);
  return {
    storageKey: SQLITE_STORAGE_KEY,
    sizeBytes: exported.byteLength,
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
  let db: Database | null = null;

  try {
    const stored = window.localStorage.getItem(SQLITE_STORAGE_KEY);
    if (stored) {
      const bytes = base64ToUint8(stored);
      const candidate = new SQL.Database(bytes);
      verifySqliteTables(candidate);
      createSchema(candidate);
      const seeded = seedMissingRegistries(candidate);
      if (seeded) {
        saveDatabaseToLocalStorage(candidate);
      }
      db = candidate;
    }
  } catch {
    db = null;
  }

  if (!db) {
    db = new SQL.Database();
    createSchema(db);
    const legacy = loadLegacyJsonState();
    writeAllState(db, legacy ?? INITIAL_STATE);
    saveDatabaseToLocalStorage(db);
  }

  const state = readAllState(db);
  const stats = getDatabaseStats(db, state);
  return { db, state, stats };
}

// Core CRUD
export function dbAddAquarium(db: Database, aquarium: Aquarium): void {
  insertAquariumRow(db, aquarium, nextSortOrder(db, 'aquariums', false));
}

export function dbUpdateAquarium(db: Database, aquarium: Aquarium): void {
  insertAquariumRow(db, aquarium, getSortOrderById(db, 'aquariums', aquarium.id));
}

export function dbDeleteAquarium(db: Database, tankId: string): void {
  db.run('BEGIN TRANSACTION');
  try {
    db.run('DELETE FROM aquariums WHERE id = ?', [tankId]);
    db.run('DELETE FROM routines WHERE tank_id = ?', [tankId]);
    db.run('DELETE FROM measurements WHERE tank_id = ?', [tankId]);
    db.run('DELETE FROM inhabitants WHERE tank_id = ?', [tankId]);
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

export function dbUpdateAquariumParameters(
  db: Database,
  tankId: string,
  parameters: ParameterConfig[]
): void {
  db.run('UPDATE aquariums SET parameters_json = ? WHERE id = ?', [
    JSON.stringify(parameters),
    tankId,
  ]);
}

export function dbAddRoutine(db: Database, routine: RoutineRecord): void {
  insertRoutineRow(db, routine, nextSortOrder(db, 'routines', true));
}

export function dbUpdateRoutine(db: Database, routine: RoutineRecord): void {
  insertRoutineRow(db, routine, getSortOrderById(db, 'routines', routine.id));
}

export function dbDeleteRoutine(db: Database, routineId: string): void {
  db.run('DELETE FROM routines WHERE id = ?', [routineId]);
}

export function dbAddMeasurement(db: Database, measurement: MeasurementRecord): void {
  insertMeasurementRow(db, measurement, nextSortOrder(db, 'measurements', true));
}

export function dbUpdateMeasurement(db: Database, measurement: MeasurementRecord): void {
  insertMeasurementRow(db, measurement, getSortOrderById(db, 'measurements', measurement.id));
}

export function dbDeleteMeasurement(db: Database, measurementId: string): void {
  db.run('DELETE FROM measurements WHERE id = ?', [measurementId]);
}

export function dbAddInhabitant(db: Database, item: InhabitantRecord): void {
  insertInhabitantRow(db, item, nextSortOrder(db, 'inhabitants', false));
}

export function dbUpdateInhabitant(db: Database, item: InhabitantRecord): void {
  insertInhabitantRow(db, item, getSortOrderById(db, 'inhabitants', item.id));
}

export function dbDeleteInhabitant(db: Database, inhabitantId: string): void {
  db.run('DELETE FROM inhabitants WHERE id = ?', [inhabitantId]);
}

// Registries CRUD
export function dbUpsertTankStyle(db: Database, item: TankStyleRecord, isNew: boolean): void {
  const order = isNew
    ? nextSortOrder(db, 'tank_styles', false)
    : getSortOrderById(db, 'tank_styles', item.id);
  insertTankStyleRow(db, item, order);
}

export function dbDeleteTankStyle(db: Database, id: string): void {
  db.run('DELETE FROM tank_styles WHERE id = ?', [id]);
}

export function dbUpsertParameterTemplate(
  db: Database,
  item: ParameterTemplateRecord,
  isNew: boolean
): void {
  const order = isNew
    ? nextSortOrder(db, 'parameter_templates', false)
    : getSortOrderById(db, 'parameter_templates', item.id);
  insertParameterTemplateRow(db, item, order);
}

export function dbDeleteParameterTemplate(db: Database, id: string): void {
  db.run('DELETE FROM parameter_templates WHERE id = ?', [id]);
}

export function dbUpsertUnit(db: Database, item: UnitRecord, isNew: boolean): void {
  const order = isNew
    ? nextSortOrder(db, 'units', false)
    : getSortOrderById(db, 'units', item.id);
  insertUnitRow(db, item, order);
}

export function dbDeleteUnit(db: Database, id: string): void {
  db.run('DELETE FROM units WHERE id = ?', [id]);
}

export function dbUpsertRoutineCategory(
  db: Database,
  item: RoutineCategoryRecord,
  isNew: boolean
): void {
  const order = isNew
    ? nextSortOrder(db, 'routine_categories', false)
    : getSortOrderById(db, 'routine_categories', item.id);
  insertRoutineCategoryRow(db, item, order);
}

export function dbDeleteRoutineCategory(db: Database, id: string): void {
  db.run('DELETE FROM routine_categories WHERE id = ?', [id]);
}

export function dbUpsertRoutineTemplate(
  db: Database,
  item: RoutineTemplateRecord,
  isNew: boolean
): void {
  const order = isNew
    ? nextSortOrder(db, 'routine_templates', false)
    : getSortOrderById(db, 'routine_templates', item.id);
  insertRoutineTemplateRow(db, item, order);
}

export function dbDeleteRoutineTemplate(db: Database, id: string): void {
  db.run('DELETE FROM routine_templates WHERE id = ?', [id]);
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
  const lower = file.name.toLowerCase();
  const isSqlite = lower.endsWith('.sqlite') || lower.endsWith('.db') || lower.endsWith('.sqlite3');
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
