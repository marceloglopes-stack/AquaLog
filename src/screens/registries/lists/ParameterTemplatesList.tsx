import React from 'react';
import { ChevronRight } from 'lucide-react';
import { ParameterTemplateRecord, WaterTypeFilter } from '../../../types/aqualog';
import { WATER_FILTER_LABELS } from '../constants';
import { EmptyListState, FilterRow, SearchInput } from '../shared';

interface ParameterTemplatesListProps {
  items: ParameterTemplateRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  waterFilter: 'all' | WaterTypeFilter;
  onWaterFilterChange: (val: 'all' | WaterTypeFilter) => void;
  onEdit: (id: string) => void;
}

export function ParameterTemplatesList({
  items,
  search,
  onSearchChange,
  waterFilter,
  onWaterFilterChange,
  onEdit,
}: ParameterTemplatesListProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar parâmetro..."
      />
      <FilterRow
        options={[
          { id: 'all', label: 'Todos' },
          { id: 'freshwater', label: 'Água doce' },
          { id: 'saltwater', label: 'Água salgada' },
          { id: 'both', label: 'Ambos' },
        ]}
        value={waterFilter}
        onChange={(val) => onWaterFilterChange(val as 'all' | WaterTypeFilter)}
      />
      {items.length === 0 ? (
        <EmptyListState text="Nenhum parâmetro encontrado com este filtro." />
      ) : (
        <div className="flex flex-col gap-2.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onEdit(item.id)}
              className="w-full rounded-[18px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3 text-left hover:border-light-primary transition-colors cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-headline text-[14px] font-semibold text-light-on-surface truncate">
                    {item.label}
                  </span>
                  {item.unit && (
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      ({item.unit})
                    </span>
                  )}
                  {item.isPrimary && (
                    <span className="px-1.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[10px] font-medium">
                      Principal
                    </span>
                  )}
                </div>
                <p className="font-mono text-[12px] text-light-on-surface-variant tabular-nums mt-0.5">
                  Alvo: {item.target} • {WATER_FILTER_LABELS[item.waterType]}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
