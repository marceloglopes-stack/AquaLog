import { Database } from 'sql.js';
import {
  AquaLogState,
  Aquarium,
  InhabitantRecord,
  MeasurementRecord,
  ParameterTemplateRecord,
  RoutineCategoryRecord,
  RoutineRecord,
  RoutineTemplateRecord,
  TankStyleRecord,
  UnitRecord,
  WaterTypeFilter,
} from '../types/aqualog';
import { safeJsonParse, setMetaValue, tableExists } from './core';
import {
  insertAquariumRow,
  insertInhabitantRow,
  insertMeasurementRow,
  insertParameterTemplateRow,
  insertRoutineCategoryRow,
  insertRoutineRow,
  insertRoutineTemplateRow,
  insertTankStyleRow,
  insertUnitRow,
  mapAquariumRow,
  mapRoutineRow,
} from './mappers';
import { normalizeState } from './normalizer';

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

export function readAllState(db: Database): AquaLogState {
  const aquariums: Aquarium[] = [];
  const aqStmt = db.prepare('SELECT * FROM aquariums ORDER BY sort_order ASC, id ASC');
  try {
    while (aqStmt.step()) {
      aquariums.push(mapAquariumRow(aqStmt.getAsObject()));
    }
  } finally {
    aqStmt.free();
  }

  const routines: RoutineRecord[] = [];
  const rStmt = db.prepare('SELECT * FROM routines ORDER BY sort_order ASC, id ASC');
  try {
    while (rStmt.step()) {
      routines.push(mapRoutineRow(rStmt.getAsObject()));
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
          waterType: (
            wt === 'saltwater' || wt === 'both' ? wt : 'freshwater'
          ) as WaterTypeFilter,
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
          category: cat === 'dosagem' || cat === 'geral' ? cat : 'parametro',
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
          waterType: (
            wt === 'saltwater' || wt === 'both' ? wt : 'freshwater'
          ) as WaterTypeFilter,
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
