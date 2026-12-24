import { ParameterConfig } from '../types/aqualog';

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
  const nums = matches
    .map((m) => parseFloat(m.replace(',', '.')))
    .filter((n) => !Number.isNaN(n));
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
  if (rawValue === undefined || rawValue.trim() === '') return true;
  const num = parseBrNumber(rawValue);
  if (Number.isNaN(num)) return false;
  if (typeof param.min !== 'number' || typeof param.max !== 'number') return true;
  return num >= param.min && num <= param.max;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1).replace('.', ',')} KB`;
  return `${(kb / 1024).toFixed(2).replace('.', ',')} MB`;
}
