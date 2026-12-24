import React from 'react';
import { ChevronRight } from 'lucide-react';
import {
  RoutineCategoryRecord,
  RoutineTemplateRecord,
  WaterTypeFilter,
} from '../../../types/aqualog';
import { ICON_OPTIONS, WATER_FILTER_LABELS } from '../constants';
import { EmptyListState, FilterRow, SearchInput } from '../shared';

export type RoutineSubTab = 'categories' | 'templates';

interface RoutinesRegistryListProps {
  subTab: RoutineSubTab;
  onSubTabChange: (tab: RoutineSubTab) => void;
  totalCategories: number;
  totalTemplates: number;
  categories: RoutineCategoryRecord[];
  allCategories: RoutineCategoryRecord[];
  templates: RoutineTemplateRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  waterFilter: 'all' | WaterTypeFilter;
  onWaterFilterChange: (val: 'all' | WaterTypeFilter) => void;
  onEditCategory: (id: string) => void;
  onEditTemplate: (id: string) => void;
}

export function RoutinesRegistryList({
  subTab,
  onSubTabChange,
  totalCategories,
  totalTemplates,
  categories,
  allCategories,
  templates,
  search,
  onSearchChange,
  waterFilter,
  onWaterFilterChange,
  onEditCategory,
  onEditTemplate,
}: RoutinesRegistryListProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <div
        role="tablist"
        aria-label="Tipo de cadastro de rotina"
        className="grid grid-cols-2 p-1 rounded-[14px] bg-light-surface-container"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'categories'}
          onClick={() => onSubTabChange('categories')}
          className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer ${
            subTab === 'categories'
              ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Categorias ({totalCategories})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'templates'}
          onClick={() => onSubTabChange('templates')}
          className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer ${
            subTab === 'templates'
              ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Modelos ({totalTemplates})
        </button>
      </div>

      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder={subTab === 'categories' ? 'Buscar categoria...' : 'Buscar modelo...'}
      />

      {subTab === 'templates' && (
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
      )}

      {subTab === 'categories' ? (
        categories.length === 0 ? (
          <EmptyListState text="Nenhuma categoria encontrada." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {categories.map((item) => {
              const iconMeta =
                ICON_OPTIONS.find((o) => o.key === item.iconKey) || ICON_OPTIONS[0];
              const Icon = iconMeta.Icon;
              const toneClass =
                item.tone === 'amber'
                  ? 'bg-warning-container text-on-warning-container'
                  : item.tone === 'tertiary'
                  ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                  : item.tone === 'success'
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-light-surface-container-low text-light-primary';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onEditCategory(item.id)}
                  className="w-full rounded-[18px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3 text-left hover:border-light-primary transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 ${toneClass}`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <div className="min-w-0">
                      <span className="block font-headline text-[14px] font-semibold text-light-on-surface truncate">
                        {item.label}
                      </span>
                      <span className="block text-[12px] text-light-on-surface-variant truncate">
                        {item.labelSaltwater
                          ? `Salgada: ${item.labelSaltwater}`
                          : `Código: ${item.code}`}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
                </button>
              );
            })}
          </div>
        )
      ) : templates.length === 0 ? (
        <EmptyListState text="Nenhum modelo de rotina encontrado." />
      ) : (
        <div className="flex flex-col gap-2.5">
          {templates.map((item) => {
            const cat = allCategories.find((c) => c.code === item.categoryCode);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onEditTemplate(item.id)}
                className="w-full rounded-[18px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3 text-left hover:border-light-primary transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <span className="block font-headline text-[14px] font-semibold text-light-on-surface truncate">
                    {item.title}
                  </span>
                  <span className="block text-[12px] text-light-on-surface-variant truncate mt-0.5">
                    {cat?.label || item.categoryCode} • {item.frequency} •{' '}
                    {WATER_FILTER_LABELS[item.waterType]}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
