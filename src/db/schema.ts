import { Database } from 'sql.js';
import { INITIAL_STATE } from '../data/seedData';
import { getTodayKey } from '../utils/date';
import { tableCount } from './core';
import {
  insertParameterTemplateRow,
  insertRoutineCategoryRow,
  insertRoutineTemplateRow,
  insertTankStyleRow,
  insertUnitRow,
} from './mappers';

export function createSchema(db: Database): void {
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

export function seedMissingRegistries(db: Database): boolean {
  let changed = false;

  db.run('BEGIN TRANSACTION');
  try {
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
      if (Number(legacy[0]?.values?.[0]?.[0] ?? 0) > 0) {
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
      db.run(
        "UPDATE routines SET frequency = 'Customizada' WHERE frequency = 'A cada 3 dias'"
      );
      changed = true;
    }

    // Backfill start_date for legacy Quinzenal/Mensal routines so their recurrence stays anchored
    const unanchored = db.prepare(
      "SELECT id, specific_dates_json FROM routines WHERE frequency IN ('Quinzenal', 'Mensal') AND (start_date IS NULL OR start_date = '')"
    );
    try {
      const updates: Array<{ id: string; startDate: string }> = [];
      const fallbackToday = getTodayKey();
      while (unanchored.step()) {
        const row = unanchored.getAsObject();
        const id = String(row.id);
        let derived = fallbackToday;
        if (typeof row.specific_dates_json === 'string') {
          try {
            const parsed: unknown = JSON.parse(row.specific_dates_json);
            if (Array.isArray(parsed)) {
              const sorted = parsed
                .filter((d): d is string => typeof d === 'string' && d.length > 0)
                .sort();
              if (sorted.length > 0) derived = sorted[0];
            }
          } catch {
            // Keep fallbackToday when legacy JSON is unreadable
          }
        }
        updates.push({ id, startDate: derived });
      }
      updates.forEach(({ id, startDate }) => {
        db.run('UPDATE routines SET start_date = ? WHERE id = ?', [startDate, id]);
        changed = true;
      });
    } finally {
      unanchored.free();
    }

    db.run('COMMIT');
    return changed;
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}
