import { WeekdayShort } from '../types/aqualog';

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

const WEEKDAY_FULL = [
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

/** Returns today's date in the device's local timezone as `YYYY-MM-DD`. */
export function getTodayKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseDateKey(key: string): Date {
  const parts = key.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(year, month - 1, day);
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

export function formatDateTimePt(iso: string | null): string {
  if (!iso) return 'Agora';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
