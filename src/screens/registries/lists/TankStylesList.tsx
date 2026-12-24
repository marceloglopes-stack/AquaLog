import React from 'react';
import { ChevronRight } from 'lucide-react';
import { TankStyleRecord, WaterTypeFilter } from '../../../types/aqualog';
import { EmptyListState, FilterRow, SearchInput } from '../shared';

interface TankStylesListProps {
  items: TankStyleRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  waterFilter: 'all' | WaterTypeFilter;
  onWaterFilterChange: (val: 'all' | WaterTypeFilter) => void;
  onEdit: (id: string) => void;
}

export function TankStylesList({
  items,
  search,
  onSearchChange,
  waterFilter,
  onWaterFilterChange,
  onEdit,
}: TankStylesListProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <SearchInput value={search} onChange={onSearchChange} placeholder="Buscar estilo..." />
      <FilterRow
        options={[
          { id: 'all', label: 'Todos' },
          { id: 'freshwater', label: 'Água doce' },
          { id: 'saltwater', label: 'Água salgada' },
        ]}
        value={waterFilter}
        onChange={(val) => onWaterFilterChange(val as 'all' | WaterTypeFilter)}
      />
      {items.length === 0 ? (
        <EmptyListState text="Nenhum estilo encontrado com este filtro." />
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
                <span className="block font-headline text-[14px] font-semibold text-light-on-surface truncate">
                  {item.label}
                </span>
                <p className="text-[12px] text-light-on-surface-variant truncate mt-0.5">
                  {item.description || item.value}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-[11px] font-medium">
                  {item.waterType === 'saltwater' ? 'Salgada' : 'Doce'}
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-variant" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
