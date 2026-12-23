import { MeasurementRecord, ParameterConfig, RoutineRecord, WeekdayShort } from '../types/aqualog';

export const TODAY_KEY = '2026-12-22';

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const MONTH_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export const WEEKDAY_LABELS: WeekdayShort[] = [
  'Dom',
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
];

export const WEEKDAY_MON_FIRST: WeekdayShort[] = [
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
  'Dom',
];

export const WEEKDAY_FULL = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toDateKey(year: number, monthZeroIdx: number, day: number): string {
  return `${year}-${pad2(monthZeroIdx + 1)}-${pad2(day)}`;
}

export function parseDateKey(key: string): Date {
  const parts = key.split('-').map(Number);
  return new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
}

export function formatBrDate(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function formatShortDate(isoDate: string): string {
  const dt = parseDateKey(isoDate);
  return `${pad2(dt.getDate())} ${MONTH_SHORT[dt.getMonth()]}`;
}

export function formatSetupDateShort(isoDate: string): string {
  const dt = parseDateKey(isoDate);
  const yr = String(dt.getFullYear()).slice(-2);
  return `${pad2(dt.getDate())} ${MONTH_SHORT[dt.getMonth()]} ${yr}`;
}

export function formatFullDayHeading(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return `${WEEKDAY_FULL[dt.getDay()]}, ${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}`;
}

export function parseBrNumber(raw: string | undefined): number {
  if (!raw) return NaN;
  const cleaned = String(raw)
    .replace(/\s+/g, '')
    .replace(/[^\d,.-]/g, '')
    .replace(',', '.');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

export function parseRangeBounds(rangeStr: string): { min?: number; max?: number } {
  const matches = String(rangeStr).match(/-?\d+(?:[.,]\d+)?/g);
  if (!matches || matches.length === 0) return {};
  const nums = matches.map((m) => parseFloat(m.replace(',', '.'))).filter((n) => !Number.isNaN(n));
  if (nums.length === 1) {
    return { min: 0, max: nums[0] };
  }
  return {
    min: Math.min(nums[0], nums[1]),
    max: Math.max(nums[0], nums[1]),
  };
}

export function formatBrNumber(num: number, decimals: number): string {
  if (!Number.isFinite(num)) return '—';
  return num.toFixed(decimals).replace('.', ',');
}

export function formatWithUnit(rawValue: string | undefined, param: ParameterConfig): string {
  if (!rawValue) return '—';
  if (!param.unit) return rawValue;
  if (param.unit === '°C') return `${rawValue}°C`;
  if (param.unit === 'sg') return rawValue;
  return `${rawValue} ${param.unit}`;
}

export function isValueInRange(rawValue: string | undefined, param: ParameterConfig): boolean {
  const num = parseBrNumber(rawValue);
  if (Number.isNaN(num)) return true;
  if (typeof param.min !== 'number' || typeof param.max !== 'number') return true;
  return num >= param.min && num <= param.max;
}

export function isRoutineDoneOnDate(routine: RoutineRecord, dateKey: string): boolean {
  if (routine.completedDates && routine.completedDates.includes(dateKey)) {
    return true;
  }
  if (routine.status === 'done' && (!routine.completedDates || routine.completedDates.length === 0)) {
    return dateKey <= TODAY_KEY;
  }
  return false;
}

export function getDiffInDays(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86400000);
}

export function addDaysToDateKey(dateKey: string, daysToAdd: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + daysToAdd);
  return toDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function getFirstOccurrenceFromStart(
  startDate: string,
  days: WeekdayShort[]
): string {
  if (!days || days.length === 0) return startDate;
  for (let offset = 0; offset < 7; offset++) {
    const candidate = addDaysToDateKey(startDate, offset);
    const wd = WEEKDAY_LABELS[parseDateKey(candidate).getDay()];
    if (days.includes(wd)) return candidate;
  }
  return startDate;
}

function isLastWeekdayOfMonth(dt: Date): boolean {
  const next = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + 7);
  return next.getMonth() !== dt.getMonth();
}

function matchesMonthlyAnchor(anchorKey: string, dateKey: string): boolean {
  const anchor = parseDateKey(anchorKey);
  const dt = parseDateKey(dateKey);
  if (dt.getDay() !== anchor.getDay()) return false;
  const anchorWeekIdx = Math.floor((anchor.getDate() - 1) / 7);
  const dtWeekIdx = Math.floor((dt.getDate() - 1) / 7);
  if (dtWeekIdx === anchorWeekIdx) return true;
  if (anchorWeekIdx === 4 && isLastWeekdayOfMonth(dt)) return true;
  return false;
}

export function getRoutineEffectiveStartDate(routine: Pick<RoutineRecord, 'startDate' | 'specificDates'>): string | undefined {
  if (routine.startDate) return routine.startDate;
  if (routine.specificDates && routine.specificDates.length > 0) {
    return [...routine.specificDates].sort()[0];
  }
  return undefined;
}

export function isRoutineScheduledOnDate(routine: RoutineRecord, dateKey: string): boolean {
  const start = getRoutineEffectiveStartDate(routine);
  if (start && dateKey < start) {
    return false;
  }
  if (routine.specificDates && routine.specificDates.includes(dateKey)) {
    return true;
  }
  if (routine.frequency === 'Diária') {
    return true;
  }
  const dt = parseDateKey(dateKey);
  const wd = WEEKDAY_LABELS[dt.getDay()];
  if (routine.frequency === 'Semanal' && routine.days.includes(wd)) {
    return true;
  }
  if (routine.frequency === 'Customizada' && routine.days.includes(wd)) {
    return true;
  }
  if (routine.frequency === 'Quinzenal' && start) {
    const anchor = getFirstOccurrenceFromStart(start, routine.days);
    if (dateKey < anchor) return false;
    return getDiffInDays(anchor, dateKey) % 14 === 0;
  }
  if (routine.frequency === 'Mensal' && start) {
    const anchor = getFirstOccurrenceFromStart(start, routine.days);
    if (dateKey < anchor) return false;
    return matchesMonthlyAnchor(anchor, dateKey);
  }
  return false;
}

export function getUpcomingRoutineDates(
  routine: Pick<RoutineRecord, 'frequency' | 'days' | 'startDate'>,
  count = 3
): string[] {
  const start = routine.startDate || TODAY_KEY;
  const mock: RoutineRecord = {
    id: '__preview__',
    tankId: '',
    title: '',
    category: '',
    frequency: routine.frequency,
    days: routine.days,
    detail: '',
    status: 'scheduled',
    startDate: start,
    specificDates: [],
    completedDates: [],
  };
  const results: string[] = [];
  for (let offset = 0; offset < 160 && results.length < count; offset++) {
    const candidate = addDaysToDateKey(start, offset);
    if (isRoutineScheduledOnDate(mock, candidate)) {
      results.push(candidate);
    }
  }
  return results;
}

export function getRoutineStatusOnDate(routine: RoutineRecord, dateKey: string): RoutineRecord['status'] {
  if (isRoutineDoneOnDate(routine, dateKey)) {
    return 'done';
  }
  if (routine.status === 'overdue' && dateKey <= TODAY_KEY) {
    return 'overdue';
  }
  if (dateKey < TODAY_KEY) {
    return 'overdue';
  }
  if (dateKey === TODAY_KEY) {
    return routine.status === 'overdue' ? 'overdue' : 'pending';
  }
  return 'scheduled';
}

export interface AquariumComputedStatus {
  label: string;
  tone: 'success' | 'warning';
  reason: 'parameter' | 'overdue-measurement' | 'overdue-routine' | 'ok';
}

export function computeAquariumStatus(
  aquarium: {
    id: string;
    parameters: ParameterConfig[];
    alertOutOfRange: boolean;
  },
  measurements: MeasurementRecord[],
  routines: RoutineRecord[],
  dateKey: string = TODAY_KEY
): AquariumComputedStatus {
  // 1. Parameter out of range (only when alerts are enabled for the aquarium)
  if (aquarium.alertOutOfRange) {
    const tankMeasurements = [...measurements]
      .filter((m) => m.tankId === aquarium.id)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

    const hasOutOfRange = aquarium.parameters.some((param) => {
      if (typeof param.min !== 'number' || typeof param.max !== 'number') {
        return false;
      }
      const latestForParam = tankMeasurements.find(
        (m) => m.values && m.values[param.name] !== undefined && m.values[param.name] !== ''
      );
      if (!latestForParam) return false;
      return !isValueInRange(latestForParam.values[param.name], param);
    });

    if (hasOutOfRange) {
      return { label: 'Fora da faixa', tone: 'warning', reason: 'parameter' };
    }
  }

  // 2. Overdue routines (pending routines strictly due today stay 'Estável' per Option A)
  const overdueRoutines = routines.filter(
    (r) => r.tankId === aquarium.id && getRoutineStatusOnDate(r, dateKey) === 'overdue'
  );

  if (overdueRoutines.some((r) => r.category === 'medicao')) {
    return { label: 'Medir hoje', tone: 'warning', reason: 'overdue-measurement' };
  }

  if (overdueRoutines.length > 0) {
    return { label: 'Rotina atrasada', tone: 'warning', reason: 'overdue-routine' };
  }

  // 3. Everything in range and no overdue routines
  return { label: 'Estável', tone: 'success', reason: 'ok' };
}

export interface ChartSeriesData {
  points: { x: number; y: number; value: string; rawNum: number; dateLabel: string; date: string; inRange: boolean }[];
  bandY: number;
  bandHeight: number;
  currentText: string;
  avgText: string;
  deltaText: string;
  deltaIsPositive: boolean;
  inRange: boolean;
  dateStart: string;
  dateMid: string;
  dateEnd: string;
}

export function buildParameterSeries(
  records: MeasurementRecord[],
  param: ParameterConfig
): ChartSeriesData {
  const sorted = [...records]
    .filter((r) => r.values && r.values[param.name] !== undefined && r.values[param.name] !== '')
    .sort((a, b) => {
      const aKey = `${a.date} ${a.time}`;
      const bKey = `${b.date} ${b.time}`;
      return aKey.localeCompare(bKey);
    })
    .slice(-6);

  const viewWidth = 300;
  const xPad = 14;
  const topY = 16;
  const bottomY = 92;

  if (sorted.length === 0) {
    return {
      points: [],
      bandY: 28,
      bandHeight: 44,
      currentText: '—',
      avgText: '—',
      deltaText: '0,0',
      deltaIsPositive: true,
      inRange: true,
      dateStart: '—',
      dateMid: '—',
      dateEnd: '—',
    };
  }

  const parsed = sorted.map((r) => ({
    record: r,
    value: r.values[param.name],
    num: parseBrNumber(r.values[param.name]),
  }));

  const validNums = parsed.map((p) => p.num).filter((n) => Number.isFinite(n));
  const minBound = typeof param.min === 'number' ? param.min : Math.min(...validNums, 0);
  const maxBound = typeof param.max === 'number' ? param.max : Math.max(...validNums, 1);
  const spanBound = Math.max(maxBound - minBound, 0.001);

  const domainMin = Math.min(...validNums, minBound) - spanBound * 0.45;
  const domainMax = Math.max(...validNums, maxBound) + spanBound * 0.45;
  const domainSpan = Math.max(domainMax - domainMin, 0.001);

  const mapY = (val: number) => {
    const ratio = (val - domainMin) / domainSpan;
    return bottomY - ratio * (bottomY - topY);
  };

  const rawBandTop = mapY(maxBound);
  const rawBandBottom = mapY(minBound);
  const bandY = Math.max(6, Math.min(rawBandTop, bottomY - 12));
  const bandHeight = Math.max(14, Math.min(bottomY - bandY, rawBandBottom - bandY));

  const points = parsed.map((item, idx) => {
    const x =
      parsed.length === 1
        ? viewWidth / 2
        : xPad + (idx / (parsed.length - 1)) * (viewWidth - xPad * 2);
    const y = Number.isFinite(item.num) ? mapY(item.num) : (topY + bottomY) / 2;
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      value: item.value,
      rawNum: item.num,
      dateLabel: formatShortDate(item.record.date),
      date: item.record.date,
      inRange: isValueInRange(item.value, param),
    };
  });

  const latest = parsed[parsed.length - 1];
  const prev = parsed.length > 1 ? parsed[parsed.length - 2] : latest;

  const sampleHasDecimals = parsed.some((p) => p.value.includes(',') || (p.value.includes('.') && param.unit === 'sg'));
  const decimals = param.unit === 'sg' ? 3 : param.name === 'PO4' && (latest.num < 1) ? 2 : sampleHasDecimals ? 1 : 0;

  const avgNum = validNums.reduce((acc, v) => acc + v, 0) / Math.max(validNums.length, 1);
  const deltaNum = Number.isFinite(latest.num) && Number.isFinite(prev.num) ? latest.num - prev.num : 0;

  const formatNum = (val: number) => {
    if (param.unit === 'sg') {
      return val.toFixed(3);
    }
    return formatBrNumber(val, decimals);
  };

  const formattedAvgBase = formatNum(avgNum);
  const avgText =
    param.unit === '°C'
      ? `${formattedAvgBase}°C`
      : param.unit && param.unit !== 'sg'
      ? `${formattedAvgBase} ${param.unit}`
      : formattedAvgBase;

  const sign = deltaNum > 0.0001 ? '+' : deltaNum < -0.0001 ? '' : '';
  const deltaUnitSuffix = param.unit === '°C' ? '°C' : param.unit === 'ppm' ? ' ppm' : '';
  const deltaText =
    Math.abs(deltaNum) < 0.0005
      ? param.unit === 'sg'
        ? '0,000'
        : decimals === 0
        ? '0'
        : '0,0'
      : `${sign}${deltaNum.toFixed(decimals).replace('.', ',')}${deltaUnitSuffix}`;

  const midIdx = Math.floor((sorted.length - 1) / 2);

  return {
    points,
    bandY: Math.round(bandY * 10) / 10,
    bandHeight: Math.round(bandHeight * 10) / 10,
    currentText: formatWithUnit(latest.value, param),
    avgText,
    deltaText,
    deltaIsPositive: isValueInRange(latest.value, param),
    inRange: isValueInRange(latest.value, param),
    dateStart: formatShortDate(sorted[0].date),
    dateMid: formatShortDate(sorted[midIdx].date),
    dateEnd: formatShortDate(sorted[sorted.length - 1].date),
  };
}
