import React from 'react';
import { ChevronRight } from 'lucide-react';
import { UnitCategory, UnitRecord } from '../../../types/aqualog';
import { UNIT_CAT_LABELS } from '../constants';
import { EmptyListState, FilterRow, SearchInput } from '../shared';

interface UnitsListProps {
  items: UnitRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  unitFilter: 'all' | UnitCategory;
  onUnitFilterChange: (val: 'all' | UnitCategory) => void;
  onEdit: (id: string) => void;
}

export function UnitsList({
  items,
  search,
  onSearchChange,
  unitFilter,
  onUnitFilterChange,
  onEdit,
}: UnitsListProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <SearchInput value={search} onChange={onSearchChange} placeholder="Buscar unidade..." />
      <FilterRow
        options={[
          { id: 'all', label: 'Todas' },
          { id: 'parametro', label: 'Parâmetro' },
          { id: 'dosagem', label: 'Dosagem' },
          { id: 'geral', label: 'Geral' },
        ]}
        value={unitFilter}
        onChange={(val) => onUnitFilterChange(val as 'all' | UnitCategory)}
      />
      {items.length === 0 ? (
        <EmptyListState text="Nenhuma unidade encontrada com este filtro." />
      ) : (
        <div className="flex flex-col gap-2.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onEdit(item.id)}
              className="w-full rounded-[18px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3 text-left hover:border-light-primary transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="min-w-[46px] px-2 h-9 rounded-[10px] bg-light-surface-container-low text-light-primary font-mono text-[12px] font-semibold flex items-center justify-center shrink-0">
                  {item.symbol}
                </span>
                <div className="min-w-0">
                  <span className="block font-headline text-[14px] font-semibold text-light-on-surface truncate">
                    {item.name}
                  </span>
                  <span className="block text-[12px] text-light-on-surface-variant">
                    {UNIT_CAT_LABELS[item.category]}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
