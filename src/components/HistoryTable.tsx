import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { MeasurementRecord, ParameterConfig } from '../types/aqualog';
import { formatBrDate, formatWithUnit } from '../utils/format';

interface HistoryTableProps {
  records: MeasurementRecord[];
  activeParam?: ParameterConfig;
  pageSize?: number;
  onEdit: (record: MeasurementRecord) => void;
}

export function HistoryTable({
  records,
  activeParam,
  pageSize = 5,
  onEdit,
}: HistoryTableProps) {
  const [page, setPage] = useState(1);

  const sorted = [...records].sort((a, b) =>
    `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const startIdx = (page - 1) * pageSize;
  const pageItems = sorted.slice(startIdx, startIdx + pageSize);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface">
          Histórico de medições
        </h3>
        <span className="text-[12px] font-medium text-light-on-surface-variant tabular-nums">
          {sorted.length} {sorted.length === 1 ? 'medição' : 'medições'}
        </span>
      </div>

      <div className="w-full rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
              <th
                scope="col"
                className="px-3 md:px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant"
              >
                Data
              </th>
              <th
                scope="col"
                className="px-3 md:px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant"
              >
                Hora
              </th>
              {activeParam && (
                <th
                  scope="col"
                  className="hidden sm:table-cell px-3 md:px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant"
                >
                  {activeParam.label}
                </th>
              )}
              <th
                scope="col"
                className="px-3 md:px-4 py-2.5 text-right text-[12px] font-medium text-light-on-surface-variant"
              >
                Ação
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-surface-container">
            {pageItems.length === 0 ? (
              <tr>
                <td
                  colSpan={activeParam ? 4 : 3}
                  className="px-4 py-6 text-center text-[13px] text-light-on-surface-variant"
                >
                  Nenhuma medição registrada.
                </td>
              </tr>
            ) : (
              pageItems.map((rec) => (
                <tr key={rec.id} className="hover:bg-light-surface-container-low/50 transition-colors">
                  <td className="px-3 md:px-4 py-2.5 font-mono text-[12px] font-medium text-light-on-surface tabular-nums whitespace-nowrap">
                    {formatBrDate(rec.date)}
                  </td>
                  <td className="px-3 md:px-4 py-2.5 font-mono text-[12px] text-light-on-surface-variant tabular-nums whitespace-nowrap">
                    {rec.time}
                  </td>
                  {activeParam && (
                    <td className="hidden sm:table-cell px-3 md:px-4 py-2.5 font-mono text-[12px] font-medium text-light-on-surface tabular-nums whitespace-nowrap">
                      {formatWithUnit(rec.values[activeParam.name], activeParam)}
                    </td>
                  )}
                  <td className="px-3 md:px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onEdit(rec)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-light-surface-container-low text-light-primary text-[12px] font-medium hover:bg-light-secondary-container transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between gap-2 border-t border-light-outline-variant bg-light-surface-container-low px-3 md:px-4 py-2.5">
          <span className="text-[12px] font-medium text-light-on-surface-variant tabular-nums">
            Página {page} de {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Página anterior"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-light-surface-container-lowest border border-light-outline-variant text-[12px] font-medium text-light-on-surface disabled:opacity-40 hover:bg-light-surface-container transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Próxima página"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-light-surface-container-lowest border border-light-outline-variant text-[12px] font-medium text-light-on-surface disabled:opacity-40 hover:bg-light-surface-container transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Próxima</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
