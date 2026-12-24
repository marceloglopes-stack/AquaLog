import { RoutineRecord, WeekdayShort } from '../types/aqualog';
import {
  addDaysToDateKey,
  getDiffInDays,
  getTodayKey,
  parseDateKey,
  WEEKDAY_LABELS,
} from './date';

export function isRoutineDoneOnDate(
  routine: RoutineRecord,
  dateKey: string,
  todayKey: string = getTodayKey()
): boolean {
  if (routine.completedDates && routine.completedDates.includes(dateKey)) {
    return true;
  }
  if (
    routine.status === 'done' &&
    (!routine.completedDates || routine.completedDates.length === 0)
  ) {
    return dateKey <= todayKey;
  }
  return false;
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

export function getRoutineEffectiveStartDate(
  routine: Pick<RoutineRecord, 'startDate' | 'specificDates'>
): string | undefined {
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
  if (routine.frequency === 'Quinzenal') {
    if (!start) return routine.days.includes(wd);
    const anchor = getFirstOccurrenceFromStart(start, routine.days);
    if (dateKey < anchor) return false;
    return getDiffInDays(anchor, dateKey) % 14 === 0;
  }
  if (routine.frequency === 'Mensal') {
    if (!start) return routine.days.includes(wd);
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
  const start = routine.startDate || getTodayKey();
  const previewRecord: RoutineRecord = {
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
    if (isRoutineScheduledOnDate(previewRecord, candidate)) {
      results.push(candidate);
    }
  }
  return results;
}

export function getRoutineStatusOnDate(
  routine: RoutineRecord,
  dateKey: string,
  todayKey: string = getTodayKey()
): RoutineRecord['status'] {
  if (isRoutineDoneOnDate(routine, dateKey, todayKey)) {
    return 'done';
  }
  if (routine.status === 'overdue' && dateKey <= todayKey) {
    return 'overdue';
  }
  if (dateKey < todayKey) {
    return 'overdue';
  }
  if (dateKey === todayKey) {
    return routine.status === 'overdue' ? 'overdue' : 'pending';
  }
  return 'scheduled';
}
