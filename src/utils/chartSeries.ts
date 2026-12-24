import { MeasurementRecord, ParameterConfig } from '../types/aqualog';
import { formatShortDate } from './date';
import { formatBrNumber, formatWithUnit, isValueInRange, parseBrNumber } from './number';

export interface ChartSeriesData {
  points: {
    x: number;
    y: number;
    value: string;
    rawNum: number;
    dateLabel: string;
    date: string;
    inRange: boolean;
  }[];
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
  const sorted = records
    .filter((r) => r.values && r.values[param.name] !== undefined && r.values[param.name] !== '')
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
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

  const sampleHasDecimals = parsed.some(
    (p) => p.value.includes(',') || (p.value.includes('.') && param.unit === 'sg')
  );
  const decimals =
    param.unit === 'sg'
      ? 3
      : param.name === 'PO4' && latest.num < 1
      ? 2
      : sampleHasDecimals
      ? 1
      : 0;

  const avgNum = validNums.reduce((acc, v) => acc + v, 0) / Math.max(validNums.length, 1);
  const deltaNum =
    Number.isFinite(latest.num) && Number.isFinite(prev.num) ? latest.num - prev.num : 0;

  const formatNum = (val: number) =>
    param.unit === 'sg' ? val.toFixed(3) : formatBrNumber(val, decimals);

  const formattedAvgBase = formatNum(avgNum);
  const avgText =
    param.unit === '°C'
      ? `${formattedAvgBase}°C`
      : param.unit && param.unit !== 'sg'
      ? `${formattedAvgBase} ${param.unit}`
      : formattedAvgBase;

  const sign = deltaNum > 0.0001 ? '+' : '';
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
