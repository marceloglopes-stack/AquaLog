import { useState } from 'react';
import { Aquarium, MeasurementRecord } from '../types/aqualog';
import { buildParameterSeries, formatBrDate } from '../utils/format';

interface ParameterChartCardProps {
  aquarium: Aquarium;
  measurements: MeasurementRecord[];
  activeParamIdx: number;
  onSelectParamIdx: (idx: number) => void;
}

export function ParameterChartCard({
  aquarium,
  measurements,
  activeParamIdx,
  onSelectParamIdx,
}: ParameterChartCardProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const displayParams = aquarium.parameters.slice(0, 6);
  const safeIdx = Math.min(activeParamIdx, Math.max(0, displayParams.length - 1));
  const activeParam = displayParams[safeIdx];

  if (!activeParam) {
    return null;
  }

  const series = buildParameterSeries(measurements, activeParam);
  const polylinePoints = series.points.map((p) => `${p.x},${p.y}`).join(' ');
  const activeHoverPoint = hoveredIdx !== null ? series.points[hoveredIdx] : null;
  const targetDisplay = activeParam.unit
    ? `${activeParam.target} ${activeParam.unit}`
    : activeParam.target;

  return (
    <article className="w-full rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 md:p-5 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface">
            Evolução de {activeParam.label}
          </h3>
          <p className="font-body text-[13px] leading-[18px] text-light-on-surface-variant">
            Faixa ideal: {targetDisplay}
          </p>
        </div>
        <span
          className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium whitespace-nowrap ${
            series.inRange
              ? 'bg-success-container text-on-success-container'
              : 'bg-warning-container text-on-warning-container'
          }`}
        >
          {series.inRange ? 'Na faixa' : 'Atenção'}
        </span>
      </header>

      {/* Parameter switcher buttons */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        role="group"
        aria-label="Selecionar parâmetro para gráfico"
      >
        {displayParams.map((param, idx) => {
          const isSelected = idx === safeIdx;
          return (
            <button
              key={param.name}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setHoveredIdx(null);
                onSelectParamIdx(idx);
              }}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
              }`}
            >
              {param.label}
            </button>
          );
        })}
      </div>

      {/* Inline SVG Trend Chart */}
      <div className="w-full rounded-[12px] bg-light-surface-container-low p-3.5 md:p-4 flex flex-col gap-2 relative">
        {activeHoverPoint && (
          <div className="flex items-center justify-between text-[12px] font-mono tabular-nums text-light-on-surface px-1">
            <span>{formatBrDate(activeHoverPoint.date)}</span>
            <span className="font-semibold text-light-primary">
              {activeHoverPoint.value}
              {activeParam.unit && activeParam.unit !== 'sg'
                ? activeParam.unit === '°C'
                  ? '°C'
                  : ` ${activeParam.unit}`
                : ''}
            </span>
          </div>
        )}
        <svg
          viewBox="0 0 300 108"
          className="w-full h-32 md:h-40 overflow-visible"
          role="img"
          aria-label={`Gráfico de evolução de ${activeParam.label}`}
        >
          {/* Ideal range band */}
          <rect
            x="0"
            y={series.bandY}
            width="300"
            height={series.bandHeight}
            rx="4"
            fill="var(--color-success-container)"
            opacity="0.72"
          />
          <line
            x1="0"
            y1={series.bandY}
            x2="300"
            y2={series.bandY}
            stroke="var(--color-light-outline-variant)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1={series.bandY + series.bandHeight}
            x2="300"
            y2={series.bandY + series.bandHeight}
            stroke="var(--color-light-outline-variant)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {series.points.length > 1 && (
            <polyline
              fill="none"
              stroke="var(--color-light-primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}

          {series.points.map((pt, idx) => {
            const isLast = idx === series.points.length - 1;
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={`${pt.date}-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(isHovered ? null : idx)}
              >
                <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isLast || isHovered ? 5.2 : 4}
                  fill={
                    isLast || isHovered
                      ? pt.inRange
                        ? 'var(--color-light-primary)'
                        : 'var(--color-warning)'
                      : 'var(--color-light-surface-container-lowest)'
                  }
                  stroke={
                    isLast || isHovered
                      ? 'var(--color-light-surface-container-lowest)'
                      : pt.inRange
                      ? 'var(--color-light-primary)'
                      : 'var(--color-warning)'
                  }
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        {series.points.length === 0 ? (
          <p className="text-center text-[13px] text-light-on-surface-variant py-1">
            Sem medições registradas para este parâmetro.
          </p>
        ) : (
          <div className="flex items-center justify-between font-mono text-[12px] text-light-on-surface-variant tabular-nums">
            <span>{series.dateStart}</span>
            <span>{series.dateMid}</span>
            <span>{series.dateEnd}</span>
          </div>
        )}
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-[12px] bg-light-surface-container-low p-2.5 md:p-3">
          <span className="block text-[12px] font-medium text-light-on-surface-variant">Atual</span>
          <span className="font-mono text-[15px] font-semibold text-light-on-surface tabular-nums">
            {series.currentText}
          </span>
        </div>
        <div className="rounded-[12px] bg-light-surface-container-low p-2.5 md:p-3">
          <span className="block text-[12px] font-medium text-light-on-surface-variant">
            Média 30d
          </span>
          <span className="font-mono text-[15px] font-semibold text-light-on-surface tabular-nums">
            {series.avgText}
          </span>
        </div>
        <div className="rounded-[12px] bg-light-surface-container-low p-2.5 md:p-3">
          <span className="block text-[12px] font-medium text-light-on-surface-variant">
            Variação
          </span>
          <span
            className={`font-mono text-[15px] font-semibold tabular-nums ${
              series.deltaIsPositive ? 'text-success' : 'text-warning'
            }`}
          >
            {series.deltaText}
          </span>
        </div>
      </div>
    </article>
  );
}
