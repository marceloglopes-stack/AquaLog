import { Database } from 'sql.js';
import {
  Aquarium,
  InhabitantRecord,
  MeasurementRecord,
  ParameterConfig,
  ParameterTemplateRecord,
  RoutineCategoryRecord,
  RoutineRecord,
  RoutineTemplateRecord,
  TankStyleRecord,
  UnitRecord,
} from '../types/aqualog';
import { getSortOrderById, nextSortOrder } from './core';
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

// Targeted single-row lookups (avoid full DB dumps during point mutations)
export function dbGetAquariumById(db: Database, tankId: string): Aquarium | null {
  const stmt = db.prepare('SELECT * FROM aquariums WHERE id = ? LIMIT 1');
  try {
    stmt.bind([tankId]);
    if (stmt.step()) {
      return mapAquariumRow(stmt.getAsObject());
    }
    return null;
  } finally {
    stmt.free();
  }
}

export function dbGetRoutineById(db: Database, routineId: string): RoutineRecord | null {
  const stmt = db.prepare('SELECT * FROM routines WHERE id = ? LIMIT 1');
  try {
    stmt.bind([routineId]);
    if (stmt.step()) {
      return mapRoutineRow(stmt.getAsObject());
    }
    return null;
  } finally {
    stmt.free();
  }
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
export function dbUpsertTankStyle(
  db: Database,
  item: TankStyleRecord,
  isNew: boolean
): void {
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
