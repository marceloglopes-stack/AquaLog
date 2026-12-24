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
  TankSpec,
  TankStyleRecord,
  UnitRecord,
  WeekdayShort,
} from '../types/aqualog';
import { resolveAquariumImageUrl } from '../data/seedData';
import { sanitizeImageUrl } from '../utils/url';
import { safeJsonParse } from './core';

export function mapAquariumRow(r: Record<string, unknown>): Aquarium {
  const rawImg = typeof r.image_url === 'string' ? r.image_url : undefined;
  return {
    id: String(r.id),
    name: String(r.name),
    shortName: String(r.short_name),
    waterType: r.water_type === 'saltwater' ? 'saltwater' : 'freshwater',
    subtype: String(r.subtype),
    volumeLiters: Number(r.volume_liters),
    setupDate: String(r.setup_date),
    setupDateShort: String(r.setup_date_short),
    imageUrl: sanitizeImageUrl(resolveAquariumImageUrl(rawImg)),
    subtitle: String(r.subtitle),
    nextRoutineHint: String(r.next_routine_hint),
    // Legacy compatibility columns preserved for v1/v2 backup files
    statusLabel: String(r.status_label ?? 'Estável'),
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
  };
}

export function mapRoutineRow(r: Record<string, unknown>): RoutineRecord {
  return {
    id: String(r.id),
    tankId: String(r.tank_id),
    title: String(r.title),
    category: String(r.category),
    frequency: r.frequency as RoutineRecord['frequency'],
    days: safeJsonParse<WeekdayShort[]>(r.days_json, []),
    detail: String(r.detail ?? ''),
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    status: r.status as RoutineRecord['status'],
    startDate:
      typeof r.start_date === 'string' && r.start_date ? r.start_date : undefined,
    specificDates:
      typeof r.specific_dates_json === 'string'
        ? safeJsonParse<string[]>(r.specific_dates_json, [])
        : undefined,
    completedDates:
      typeof r.completed_dates_json === 'string'
        ? safeJsonParse<string[]>(r.completed_dates_json, [])
        : undefined,
  };
}

export function insertAquariumRow(
  db: Database,
  aquarium: Aquarium,
  sortOrder: number
): void {
  const safeImageUrl = sanitizeImageUrl(aquarium.imageUrl) ?? null;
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
      safeImageUrl,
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

export function insertRoutineRow(
  db: Database,
  routine: RoutineRecord,
  sortOrder: number
): void {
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

export function insertMeasurementRow(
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

export function insertInhabitantRow(
  db: Database,
  item: InhabitantRecord,
  sortOrder: number
): void {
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

export function insertTankStyleRow(
  db: Database,
  item: TankStyleRecord,
  sortOrder: number
): void {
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

export function insertParameterTemplateRow(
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

export function insertUnitRow(db: Database, item: UnitRecord, sortOrder: number): void {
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

export function insertRoutineCategoryRow(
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

export function insertRoutineTemplateRow(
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
