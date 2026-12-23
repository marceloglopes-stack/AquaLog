export type WaterType = 'freshwater' | 'saltwater';

export type WaterTypeFilter = 'freshwater' | 'saltwater' | 'both';

export type RoutineCategory = string;

export type RoutineFrequency =
  | 'Diária'
  | 'Semanal'
  | 'Quinzenal'
  | 'Mensal'
  | 'Customizada';

export type RoutineStatus = 'pending' | 'scheduled' | 'done' | 'overdue';

export type WeekdayShort = 'Seg' | 'Ter' | 'Qua' | 'Qui' | 'Sex' | 'Sáb' | 'Dom';

export type InhabitantKind = 'fish' | 'inverts' | 'flora' | 'coral' | 'cleanup';

export type NavTab = 'aquarios' | 'rotinas' | 'parametros';

export type ThemeMode = 'light' | 'dark' | 'system';

export type UnitCategory = 'parametro' | 'dosagem' | 'geral';

export type RoutineIconKey =
  | 'droplets'
  | 'flask'
  | 'sparkles'
  | 'wrench'
  | 'thermometer'
  | 'scissors';

export type RoutineTone = 'primary' | 'amber' | 'tertiary' | 'success';

export interface TankStyleRecord {
  id: string;
  value: string;
  label: string;
  waterType: WaterType;
  description?: string;
}

export interface ParameterTemplateRecord {
  id: string;
  name: string;
  label: string;
  unit: string;
  waterType: WaterTypeFilter;
  target: string;
  min?: number;
  max?: number;
  isPrimary: boolean;
}

export interface UnitRecord {
  id: string;
  symbol: string;
  name: string;
  category: UnitCategory;
}

export interface RoutineCategoryRecord {
  id: string;
  code: string;
  label: string;
  labelSaltwater?: string;
  iconKey: RoutineIconKey;
  tone: RoutineTone;
}

export interface RoutineTemplateRecord {
  id: string;
  title: string;
  categoryCode: string;
  waterType: WaterTypeFilter;
  frequency: RoutineFrequency;
  defaultDetail: string;
  defaultNotes: string;
}

export interface ParameterConfig {
  name: string;
  label: string;
  unit: string;
  target: string;
  min?: number;
  max?: number;
  isPrimary?: boolean;
}

export interface MeasurementRecord {
  id: string;
  tankId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  notes: string;
  values: Record<string, string>;
}

export interface RoutineRecord {
  id: string;
  tankId: string;
  title: string;
  category: RoutineCategory;
  frequency: RoutineFrequency;
  days: WeekdayShort[];
  detail: string;
  notes?: string;
  status: RoutineStatus;
  startDate?: string; // YYYY-MM-DD
  specificDates?: string[]; // YYYY-MM-DD
  completedDates?: string[]; // YYYY-MM-DD overrides for recurring tasks
}

export interface InhabitantRecord {
  id: string;
  tankId: string;
  kind: InhabitantKind;
  name: string;
  scientificOrPosition: string;
  qtyOrTag: string;
  badgeText: string;
  badgeTone: 'neutral' | 'success' | 'warning' | 'secondary' | 'tertiary';
  specsText: string;
  statusOrDate: string;
  statusTone?: 'success' | 'primary' | 'neutral';
  iconTone?: 'secondary' | 'tertiary' | 'success';
  countNumeric?: number;
}

export interface TankSpec {
  label: string;
  value: string;
}

export interface Aquarium {
  id: string;
  name: string;
  shortName: string;
  waterType: WaterType;
  subtype: string;
  volumeLiters: number;
  setupDate: string; // YYYY-MM-DD
  setupDateShort: string; // e.g., "14 Mar 26"
  imageUrl?: string;
  subtitle: string;
  nextRoutineHint: string;
  statusLabel: string;
  statusTone: 'success' | 'warning';
  keySpecs: TankSpec[];
  primaryMetricNames: string[];
  parametersDesc: string;
  alertOutOfRange: boolean;
  parameters: ParameterConfig[];
  bioloadLabel?: string;
  bioloadValue?: string;
  bioloadStatus?: string;
  advancedTargets?: Record<string, string>;
}

export interface AquaLogState {
  aquariums: Aquarium[];
  routines: RoutineRecord[];
  measurements: MeasurementRecord[];
  inhabitants: InhabitantRecord[];
  tankStyles: TankStyleRecord[];
  parameterTemplates: ParameterTemplateRecord[];
  units: UnitRecord[];
  routineCategories: RoutineCategoryRecord[];
  routineTemplates: RoutineTemplateRecord[];
}

export type BackupFormat = 'json' | 'sqlite';

export interface DatabaseRecordCounts {
  aquariums: number;
  routines: number;
  measurements: number;
  inhabitants: number;
}

export interface DatabaseStats {
  storageKey: string;
  sizeBytes: number;
  lastSavedAt: string | null;
  counts: DatabaseRecordCounts;
}

export interface BackupInspection {
  format: BackupFormat;
  fileName: string;
  fileSizeBytes: number;
  exportedAt: string | null;
  counts: DatabaseRecordCounts;
  state: AquaLogState;
  rawSqliteBytes?: Uint8Array;
}
