import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  ChevronRight,
  Droplets,
  FlaskConical,
  Gauge,
  Layers,
  Plus,
  Ruler,
  Scissors,
  Search,
  Sparkles,
  Thermometer,
  Wrench,
} from 'lucide-react';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { useAquaLog } from '../context/AquaLogContext';
import {
  ParameterTemplateRecord,
  RoutineCategoryRecord,
  RoutineFrequency,
  RoutineIconKey,
  RoutineTemplateRecord,
  RoutineTone,
  TankStyleRecord,
  UnitCategory,
  UnitRecord,
  WaterType,
  WaterTypeFilter,
} from '../types/aqualog';
import { parseRangeBounds } from '../utils/format';

type SectionId = 'styles' | 'parameters' | 'units' | 'routines';
type RoutineSubTab = 'categories' | 'templates';

type ActiveRoute =
  | { kind: 'hub' }
  | { kind: 'list'; section: SectionId; routineSubTab?: RoutineSubTab };

type FormModalState = {
  section: SectionId;
  routineSubTab?: RoutineSubTab;
  editId: string | null;
} | null;

interface RegistriesScreenProps {
  onBack: () => void;
}

const WATER_FILTER_LABELS: Record<WaterTypeFilter, string> = {
  freshwater: 'Água doce',
  saltwater: 'Água salgada',
  both: 'Ambos',
};

const UNIT_CAT_LABELS: Record<UnitCategory, string> = {
  parametro: 'Parâmetro',
  dosagem: 'Dosagem',
  geral: 'Geral',
};

const FREQUENCY_OPTIONS: RoutineFrequency[] = [
  'Diária',
  'Semanal',
  'Quinzenal',
  'Mensal',
  'Customizada',
];

const ICON_OPTIONS: { key: RoutineIconKey; label: string; Icon: typeof Sparkles }[] = [
  { key: 'sparkles', label: 'Limpeza', Icon: Sparkles },
  { key: 'flask', label: 'Dosagem', Icon: FlaskConical },
  { key: 'droplets', label: 'Medição', Icon: Droplets },
  { key: 'wrench', label: 'Equipamento', Icon: Wrench },
  { key: 'thermometer', label: 'Temperatura', Icon: Thermometer },
  { key: 'scissors', label: 'Poda', Icon: Scissors },
];

const TONE_OPTIONS: { key: RoutineTone; label: string; swatchClass: string }[] = [
  { key: 'primary', label: 'Azul', swatchClass: 'bg-light-primary' },
  { key: 'amber', label: 'Âmbar', swatchClass: 'bg-warning' },
  { key: 'tertiary', label: 'Vinho', swatchClass: 'bg-light-tertiary' },
  { key: 'success', label: 'Verde', swatchClass: 'bg-success' },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function RegistriesScreen({ onBack }: RegistriesScreenProps) {
  const {
    state,
    saveTankStyle,
    deleteTankStyle,
    saveParameterTemplate,
    deleteParameterTemplate,
    saveUnit,
    deleteUnit,
    saveRoutineCategory,
    deleteRoutineCategory,
    saveRoutineTemplate,
    deleteRoutineTemplate,
  } = useAquaLog();

  const [route, setRoute] = useState<ActiveRoute>({ kind: 'hub' });
  const [formModal, setFormModal] = useState<FormModalState>(null);
  const [search, setSearch] = useState('');
  const [waterFilter, setWaterFilter] = useState<'all' | WaterTypeFilter>('all');
  const [unitFilter, setUnitFilter] = useState<'all' | UnitCategory>('all');
  const [routineSubTab, setRoutineSubTab] = useState<RoutineSubTab>('categories');

  const openList = (section: SectionId, subTab?: RoutineSubTab) => {
    setSearch('');
    setWaterFilter('all');
    setUnitFilter('all');
    if (subTab) setRoutineSubTab(subTab);
    setFormModal(null);
    setRoute({ kind: 'list', section, routineSubTab: subTab ?? routineSubTab });
  };

  const openForm = (section: SectionId, editId: string | null, subTab?: RoutineSubTab) => {
    setFormModal({ section, editId, routineSubTab: subTab ?? routineSubTab });
  };

  const closeForm = () => {
    setFormModal(null);
  };

  // Filtered lists
  const filteredStyles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tankStyles.filter((item) => {
      if (waterFilter !== 'all' && waterFilter !== 'both' && item.waterType !== waterFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [state.tankStyles, search, waterFilter]);

  const filteredParams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.parameterTemplates.filter((item) => {
      if (waterFilter !== 'all') {
        if (waterFilter === 'both' && item.waterType !== 'both') return false;
        if (
          waterFilter !== 'both' &&
          item.waterType !== waterFilter &&
          item.waterType !== 'both'
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.unit.toLowerCase().includes(q) ||
        item.target.toLowerCase().includes(q)
      );
    });
  }, [state.parameterTemplates, search, waterFilter]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.units.filter((item) => {
      if (unitFilter !== 'all' && item.category !== unitFilter) return false;
      if (!q) return true;
      return (
        item.symbol.toLowerCase().includes(q) || item.name.toLowerCase().includes(q)
      );
    });
  }, [state.units, search, unitFilter]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.routineCategories.filter((item) => {
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        (item.labelSaltwater || '').toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
      );
    });
  }, [state.routineCategories, search]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.routineTemplates.filter((item) => {
      if (waterFilter !== 'all') {
        if (waterFilter === 'both' && item.waterType !== 'both') return false;
        if (
          waterFilter !== 'both' &&
          item.waterType !== waterFilter &&
          item.waterType !== 'both'
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.frequency.toLowerCase().includes(q) ||
        item.defaultDetail.toLowerCase().includes(q)
      );
    });
  }, [state.routineTemplates, search, waterFilter]);

  // Shell wrapper
  const renderShell = (
    title: string,
    subtitle: string,
    handleBack: () => void,
    body: React.ReactNode,
    rightAction?: React.ReactNode
  ) => (
    <div className="min-h-screen bg-light-surface-container-low flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
        <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur-sm border-b border-light-surface-container-high pt-[env(safe-area-inset-top)]">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Voltar"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-headline text-[19px] leading-[24px] font-semibold text-light-on-surface truncate">
                  {title}
                </h1>
                <p className="text-[12px] leading-[16px] text-light-on-surface-variant truncate">
                  {subtitle}
                </p>
              </div>
            </div>
            {rightAction}
          </div>
        </header>

        <main className="flex-1 w-full px-4 pt-4 pb-[calc(36px+env(safe-area-inset-bottom))]">
          {body}
        </main>
      </div>
    </div>
  );

  // HUB
  if (route.kind === 'hub') {
    const cards: {
      id: SectionId;
      title: string;
      subtitle: string;
      countLabel: string;
      icon: typeof Layers;
    }[] = [
      {
        id: 'styles',
        title: 'Estilos de aquário',
        subtitle: 'Subtipos de água doce e salgada exibidos na criação',
        countLabel: `${state.tankStyles.length} itens`,
        icon: Layers,
      },
      {
        id: 'parameters',
        title: 'Parâmetros e faixas padrão',
        subtitle: 'Metas iniciais e atalhos para novas medições',
        countLabel: `${state.parameterTemplates.length} itens`,
        icon: Gauge,
      },
      {
        id: 'units',
        title: 'Unidades de medida',
        subtitle: 'Unidades padronizadas para parâmetros e dosagens',
        countLabel: `${state.units.length} itens`,
        icon: Ruler,
      },
      {
        id: 'routines',
        title: 'Categorias e modelos de rotina',
        subtitle: 'Tipos de tarefa e modelos prontos reutilizáveis',
        countLabel: `${state.routineCategories.length} cat. • ${state.routineTemplates.length} mod.`,
        icon: CalendarClock,
      },
    ];

    return renderShell(
      'Cadastros',
      'Gerencie listas e padrões do AquaLog',
      onBack,
      <div className="flex flex-col gap-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => openList(card.id)}
              className="w-full rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 flex items-center gap-3.5 text-left hover:border-light-primary transition-colors cursor-pointer"
            >
              <span className="w-11 h-11 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-headline text-[15px] leading-[20px] font-semibold text-light-on-surface">
                  {card.title}
                </span>
                <span className="block text-[12px] leading-[17px] text-light-on-surface-variant mt-0.5">
                  {card.subtitle}
                </span>
                <span className="inline-block mt-1.5 font-mono text-[11px] font-medium text-light-primary tabular-nums">
                  {card.countLabel}
                </span>
              </span>
              <ChevronRight className="w-5 h-5 text-light-on-surface-variant shrink-0" />
            </button>
          );
        })}
      </div>
    );
  }

  // Render active CRUD BottomSheetModal matching InhabitantModal pattern
  const renderFormModal = () => {
    if (!formModal) return null;

    if (formModal.section === 'styles') {
      const editing = formModal.editId
        ? state.tankStyles.find((s) => s.id === formModal.editId) || null
        : null;
      return (
        <BottomSheetModal
          open
          title={editing ? 'Editar estilo' : 'Novo estilo'}
          subtitle="Subtipo de aquário"
          onClose={closeForm}
        >
          <TankStyleForm
            key={editing?.id ?? 'new-style'}
            initial={editing}
            onSave={(data) => {
              saveTankStyle(data);
              closeForm();
            }}
            onDelete={
              editing
                ? () => {
                    deleteTankStyle(editing.id);
                    closeForm();
                  }
                : undefined
            }
            onCancel={closeForm}
          />
        </BottomSheetModal>
      );
    }

    if (formModal.section === 'parameters') {
      const editing = formModal.editId
        ? state.parameterTemplates.find((p) => p.id === formModal.editId) || null
        : null;
      return (
        <BottomSheetModal
          open
          title={editing ? 'Editar parâmetro' : 'Novo parâmetro'}
          subtitle="Catálogo de parâmetros e metas"
          onClose={closeForm}
        >
          <ParameterTemplateForm
            key={editing?.id ?? 'new-param'}
            initial={editing}
            units={state.units}
            onSave={(data) => {
              saveParameterTemplate(data);
              closeForm();
            }}
            onDelete={
              editing
                ? () => {
                    deleteParameterTemplate(editing.id);
                    closeForm();
                  }
                : undefined
            }
            onCancel={closeForm}
          />
        </BottomSheetModal>
      );
    }

    if (formModal.section === 'units') {
      const editing = formModal.editId
        ? state.units.find((u) => u.id === formModal.editId) || null
        : null;
      return (
        <BottomSheetModal
          open
          title={editing ? 'Editar unidade' : 'Nova unidade'}
          subtitle="Unidade de medida ou dosagem"
          onClose={closeForm}
        >
          <UnitForm
            key={editing?.id ?? 'new-unit'}
            initial={editing}
            onSave={(data) => {
              saveUnit(data);
              closeForm();
            }}
            onDelete={
              editing
                ? () => {
                    deleteUnit(editing.id);
                    closeForm();
                  }
                : undefined
            }
            onCancel={closeForm}
          />
        </BottomSheetModal>
      );
    }

    const subTab = formModal.routineSubTab || routineSubTab;
    if (subTab === 'categories') {
      const editing = formModal.editId
        ? state.routineCategories.find((c) => c.id === formModal.editId) || null
        : null;
      return (
        <BottomSheetModal
          open
          title={editing ? 'Editar categoria' : 'Nova categoria'}
          subtitle="Categoria de rotina"
          onClose={closeForm}
        >
          <RoutineCategoryForm
            key={editing?.id ?? 'new-cat'}
            initial={editing}
            onSave={(data) => {
              saveRoutineCategory(data);
              closeForm();
            }}
            onDelete={
              editing
                ? () => {
                    deleteRoutineCategory(editing.id);
                    closeForm();
                  }
                : undefined
            }
            onCancel={closeForm}
          />
        </BottomSheetModal>
      );
    }

    const editingTemplate = formModal.editId
      ? state.routineTemplates.find((t) => t.id === formModal.editId) || null
      : null;
    return (
      <BottomSheetModal
        open
        title={editingTemplate ? 'Editar modelo' : 'Novo modelo'}
        subtitle="Modelo reutilizável de rotina"
        onClose={closeForm}
      >
        <RoutineTemplateForm
          key={editingTemplate?.id ?? 'new-template'}
          initial={editingTemplate}
          categories={state.routineCategories}
          onSave={(data) => {
            saveRoutineTemplate(data);
            closeForm();
          }}
          onDelete={
            editingTemplate
              ? () => {
                  deleteRoutineTemplate(editingTemplate.id);
                  closeForm();
                }
              : undefined
          }
          onCancel={closeForm}
        />
      </BottomSheetModal>
    );
  };

  // LIST VIEWS
  const addBtn = (
    <button
      type="button"
      onClick={() =>
        openForm(
          route.section,
          null,
          route.section === 'routines' ? routineSubTab : undefined
        )
      }
      className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-[12px] bg-light-primary text-light-on-primary text-[12px] font-medium hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
    >
      <Plus className="w-4 h-4" />
      <span>Novo</span>
    </button>
  );

  let listView: React.ReactNode;

  if (route.section === 'styles') {
    listView = renderShell(
      'Estilos de aquário',
      `${filteredStyles.length} de ${state.tankStyles.length} estilos`,
      () => setRoute({ kind: 'hub' }),
      <div className="flex flex-col gap-3.5">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar estilo..." />
        <FilterRow
          options={[
            { id: 'all', label: 'Todos' },
            { id: 'freshwater', label: 'Água doce' },
            { id: 'saltwater', label: 'Água salgada' },
          ]}
          value={waterFilter}
          onChange={(val) => setWaterFilter(val as 'all' | WaterTypeFilter)}
        />
        {filteredStyles.length === 0 ? (
          <EmptyListState text="Nenhum estilo encontrado com este filtro." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredStyles.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openForm('styles', item.id)}
                className="w-full rounded-[18px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3 text-left hover:border-light-primary transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-headline text-[14px] font-semibold text-light-on-surface truncate">
                      {item.label}
                    </span>
                  </div>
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
      </div>,
      addBtn
    );
  } else if (route.section === 'parameters') {
    listView = renderShell(
      'Parâmetros padrão',
      `${filteredParams.length} de ${state.parameterTemplates.length} parâmetros`,
      () => setRoute({ kind: 'hub' }),
      <div className="flex flex-col gap-3.5">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar parâmetro..." />
        <FilterRow
          options={[
            { id: 'all', label: 'Todos' },
            { id: 'freshwater', label: 'Água doce' },
            { id: 'saltwater', label: 'Água salgada' },
            { id: 'both', label: 'Ambos' },
          ]}
          value={waterFilter}
          onChange={(val) => setWaterFilter(val as 'all' | WaterTypeFilter)}
        />
        {filteredParams.length === 0 ? (
          <EmptyListState text="Nenhum parâmetro encontrado com este filtro." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredParams.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openForm('parameters', item.id)}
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
      </div>,
      addBtn
    );
  } else if (route.section === 'units') {
    listView = renderShell(
      'Unidades de medida',
      `${filteredUnits.length} de ${state.units.length} unidades`,
      () => setRoute({ kind: 'hub' }),
      <div className="flex flex-col gap-3.5">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar unidade..." />
        <FilterRow
          options={[
            { id: 'all', label: 'Todas' },
            { id: 'parametro', label: 'Parâmetro' },
            { id: 'dosagem', label: 'Dosagem' },
            { id: 'geral', label: 'Geral' },
          ]}
          value={unitFilter}
          onChange={(val) => setUnitFilter(val as 'all' | UnitCategory)}
        />
        {filteredUnits.length === 0 ? (
          <EmptyListState text="Nenhuma unidade encontrada com este filtro." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredUnits.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openForm('units', item.id)}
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
      </div>,
      addBtn
    );
  } else {
    listView = renderShell(
      'Rotinas',
      'Categorias e modelos reutilizáveis',
      () => setRoute({ kind: 'hub' }),
      <div className="flex flex-col gap-3.5">
        <div
          role="tablist"
          aria-label="Tipo de cadastro de rotina"
          className="grid grid-cols-2 p-1 rounded-[14px] bg-light-surface-container"
        >
          <button
            type="button"
            role="tab"
            aria-selected={routineSubTab === 'categories'}
            onClick={() => {
              setRoutineSubTab('categories');
              setSearch('');
              setWaterFilter('all');
            }}
            className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer ${
              routineSubTab === 'categories'
                ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Categorias ({state.routineCategories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={routineSubTab === 'templates'}
            onClick={() => {
              setRoutineSubTab('templates');
              setSearch('');
              setWaterFilter('all');
            }}
            className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer ${
              routineSubTab === 'templates'
                ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Modelos ({state.routineTemplates.length})
          </button>
        </div>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={
            routineSubTab === 'categories' ? 'Buscar categoria...' : 'Buscar modelo...'
          }
        />

        {routineSubTab === 'templates' && (
          <FilterRow
            options={[
              { id: 'all', label: 'Todos' },
              { id: 'freshwater', label: 'Água doce' },
              { id: 'saltwater', label: 'Água salgada' },
              { id: 'both', label: 'Ambos' },
            ]}
            value={waterFilter}
            onChange={(val) => setWaterFilter(val as 'all' | WaterTypeFilter)}
          />
        )}

        {routineSubTab === 'categories' ? (
          filteredCategories.length === 0 ? (
            <EmptyListState text="Nenhuma categoria encontrada." />
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredCategories.map((item) => {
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
                    onClick={() => openForm('routines', item.id, 'categories')}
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
        ) : filteredTemplates.length === 0 ? (
          <EmptyListState text="Nenhum modelo de rotina encontrado." />
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredTemplates.map((item) => {
              const cat = state.routineCategories.find((c) => c.code === item.categoryCode);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openForm('routines', item.id, 'templates')}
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
      </div>,
      addBtn
    );
  }

  return (
    <>
      {listView}
      {renderFormModal()}
    </>
  );
}

// Shared small UI helpers
function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant pl-10 pr-3.5 py-2.5 text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
      />
    </div>
  );
}

function FilterRow({
  options,
  value,
  onChange,
}: {
  options: { id: string; label: string }[];
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              active
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function EmptyListState({ text }: { text: string }) {
  return (
    <div className="rounded-[20px] bg-light-surface-container-low border border-light-outline-variant p-6 text-center text-[13px] text-light-on-surface-variant">
      {text}
    </div>
  );
}

function FormActions({
  isEditing,
  onCancel,
  onDelete,
}: {
  isEditing: boolean;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      {confirmDelete && isEditing && onDelete && (
        <div className="rounded-[14px] bg-light-error-container/50 border border-light-tertiary px-3 py-2.5 flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-light-tertiary">
            Remover este item?
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1 rounded-[10px] bg-light-surface-container-lowest text-light-on-surface text-[12px] font-medium cursor-pointer"
            >
              Não
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="px-3 py-1 rounded-[10px] bg-light-tertiary text-light-on-tertiary text-[12px] font-medium cursor-pointer"
            >
              Excluir
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 pt-2">
        {isEditing && onDelete && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="py-2.5 px-3.5 rounded-[14px] border border-light-tertiary text-light-tertiary text-[13px] font-medium hover:bg-light-error-container/30 transition-colors cursor-pointer"
          >
            Remover
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-surface-container text-light-on-surface text-[14px] font-medium hover:bg-light-surface-container-high transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
        >
          {isEditing ? 'Salvar' : 'Adicionar'}
        </button>
      </div>
    </>
  );
}

// 1. Tank Style Form
function TankStyleForm({
  initial,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: TankStyleRecord | null;
  onSave: (item: Omit<TankStyleRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initial?.label || '');
  const [waterType, setWaterType] = useState<WaterType>(initial?.waterType || 'freshwater');
  const [description, setDescription] = useState(initial?.description || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Informe o nome do estilo.');
      return;
    }
    onSave({
      id: initial?.id,
      value: initial?.value || slugify(trimmed) || `estilo-${Date.now()}`,
      label: trimmed,
      waterType,
      description: description.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Tipo de água">
        {(['freshwater', 'saltwater'] as const).map((wt) => {
          const active = waterType === wt;
          return (
            <button
              key={wt}
              type="button"
              aria-pressed={active}
              onClick={() => setWaterType(wt)}
              className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {wt === 'freshwater' ? 'Água doce' : 'Água salgada'}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1 min-w-0">
        <label
          className={`text-[12px] font-medium ${
            error && !label.trim() ? 'text-light-error' : 'text-light-on-surface-variant'
          }`}
        >
          Nome do estilo <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={Boolean(error && !label.trim())}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Iwagumi, Paludário, Mangue..."
          className={`w-full rounded-[12px] border px-3 py-2 text-[13px] text-light-on-surface focus:ring-1 ${
            error && !label.trim()
              ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
              : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
          }`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Descrição
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Opcional: breve descrição do estilo"
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}

// 2. Parameter Template Form
function ParameterTemplateForm({
  initial,
  units,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: ParameterTemplateRecord | null;
  units: UnitRecord[];
  onSave: (item: Omit<ParameterTemplateRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initial?.label || '');
  const [unit, setUnit] = useState(initial?.unit ?? 'ppm');
  const [waterType, setWaterType] = useState<WaterTypeFilter>(initial?.waterType || 'freshwater');
  const [target, setTarget] = useState(initial?.target || '');
  const [isPrimary, setIsPrimary] = useState(initial?.isPrimary ?? false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Informe o nome do parâmetro.');
      return;
    }
    const targetVal = target.trim() || '—';
    const bounds = parseRangeBounds(targetVal);
    onSave({
      id: initial?.id,
      name: initial?.name || trimmed,
      label: trimmed,
      unit: unit.trim(),
      waterType,
      target: targetVal,
      min: bounds.min,
      max: bounds.max,
      isPrimary,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Tipo de água">
        {(['freshwater', 'saltwater', 'both'] as const).map((wt) => {
          const active = waterType === wt;
          return (
            <button
              key={wt}
              type="button"
              aria-pressed={active}
              onClick={() => setWaterType(wt)}
              className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {wt === 'freshwater' ? 'Doce' : wt === 'saltwater' ? 'Salgada' : 'Ambos'}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1 min-w-0">
        <label
          className={`text-[12px] font-medium ${
            error && !label.trim() ? 'text-light-error' : 'text-light-on-surface-variant'
          }`}
        >
          Nome / Sigla <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={Boolean(error && !label.trim())}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Potássio (K), Nitrito (NO2)..."
          className={`w-full rounded-[12px] border px-3 py-2 text-[13px] text-light-on-surface focus:ring-1 ${
            error && !label.trim()
              ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
              : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
          }`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Unidade
          </label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="">Sem unidade</option>
            {units.map((u) => (
              <option key={u.id} value={u.symbol}>
                {u.symbol} — {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Faixa ideal
          </label>
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Ex: 6,6 – 7,0"
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </div>
      </div>

      <label className="flex items-center justify-between gap-3 rounded-[12px] bg-light-surface-container-low px-3 py-2.5 cursor-pointer">
        <span className="text-[12px] font-medium text-light-on-surface">
          Parâmetro principal na criação do aquário
        </span>
        <input
          type="checkbox"
          checked={isPrimary}
          onChange={(e) => setIsPrimary(e.target.checked)}
          className="w-4 h-4 rounded accent-light-primary"
        />
      </label>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}

// 3. Unit Form
function UnitForm({
  initial,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: UnitRecord | null;
  onSave: (item: Omit<UnitRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [symbol, setSymbol] = useState(initial?.symbol || '');
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState<UnitCategory>(initial?.category || 'parametro');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim() || !name.trim()) {
      setError('Informe a sigla e o nome da unidade.');
      return;
    }
    onSave({
      id: initial?.id,
      symbol: symbol.trim(),
      name: name.trim(),
      category,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Categoria da unidade">
        {(['parametro', 'dosagem', 'geral'] as const).map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(cat)}
              className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {UNIT_CAT_LABELS[cat]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="flex flex-col gap-1 min-w-0">
          <label
            className={`text-[12px] font-medium ${
              error && !symbol.trim() ? 'text-light-error' : 'text-light-on-surface-variant'
            }`}
          >
            Sigla <span className="text-light-error">*</span>
          </label>
          <input
            type="text"
            aria-invalid={Boolean(error && !symbol.trim())}
            value={symbol}
            onChange={(e) => {
              setSymbol(e.target.value);
              if (error) setError('');
            }}
            placeholder="mg/L"
            className={`w-full min-w-0 rounded-[12px] border px-3 py-2 font-mono text-[13px] text-light-on-surface focus:ring-1 ${
              error && !symbol.trim()
                ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
            }`}
          />
        </div>
        <div className="col-span-2 flex flex-col gap-1 min-w-0">
          <label
            className={`text-[12px] font-medium ${
              error && !name.trim() ? 'text-light-error' : 'text-light-on-surface-variant'
            }`}
          >
            Nome <span className="text-light-error">*</span>
          </label>
          <input
            type="text"
            aria-invalid={Boolean(error && !name.trim())}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ex: Miligramas por litro"
            className={`w-full min-w-0 rounded-[12px] border px-3 py-2 text-[13px] text-light-on-surface focus:ring-1 ${
              error && !name.trim()
                ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
            }`}
          />
        </div>
      </div>
      {error && <p className="text-[12px] font-medium text-light-error -mt-2">{error}</p>}

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}

// 4a. Routine Category Form
function RoutineCategoryForm({
  initial,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: RoutineCategoryRecord | null;
  onSave: (item: Omit<RoutineCategoryRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initial?.label || '');
  const [labelSaltwater, setLabelSaltwater] = useState(initial?.labelSaltwater || '');
  const [iconKey, setIconKey] = useState<RoutineIconKey>(initial?.iconKey || 'sparkles');
  const [tone, setTone] = useState<RoutineTone>(initial?.tone || 'primary');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Informe o nome da categoria.');
      return;
    }
    onSave({
      id: initial?.id,
      code: initial?.code || slugify(trimmed) || `cat-${Date.now()}`,
      label: trimmed,
      labelSaltwater: labelSaltwater.trim() || undefined,
      iconKey,
      tone,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="flex flex-col gap-1 min-w-0">
        <label
          className={`text-[12px] font-medium ${
            error && !label.trim() ? 'text-light-error' : 'text-light-on-surface-variant'
          }`}
        >
          Nome da categoria <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={Boolean(error && !label.trim())}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Alimentação, Poda, Equipamento..."
          className={`w-full rounded-[12px] border px-3 py-2 text-[13px] text-light-on-surface focus:ring-1 ${
            error && !label.trim()
              ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
              : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
          }`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Rótulo para água salgada (opcional)
        </label>
        <input
          type="text"
          value={labelSaltwater}
          onChange={(e) => setLabelSaltwater(e.target.value)}
          placeholder="Ex: Dosagem"
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[12px] font-medium text-light-on-surface-variant">Ícone</span>
        <div className="grid grid-cols-3 gap-1.5">
          {ICON_OPTIONS.map(({ key, label: iconLabel, Icon }) => {
            const active = iconKey === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setIconKey(key)}
                className={`py-2 px-2 rounded-[12px] flex flex-col items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{iconLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[12px] font-medium text-light-on-surface-variant">
          Cor de destaque
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {TONE_OPTIONS.map((t) => {
            const active = tone === t.key;
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTone(t.key)}
                className={`py-2 px-1.5 rounded-[12px] flex items-center justify-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-light-secondary-container text-light-on-secondary-container ring-1 ring-light-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${t.swatchClass}`} />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}

// 4b. Routine Template Form
function RoutineTemplateForm({
  initial,
  categories,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: RoutineTemplateRecord | null;
  categories: RoutineCategoryRecord[];
  onSave: (item: Omit<RoutineTemplateRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title || '');
  const [categoryCode, setCategoryCode] = useState(
    initial?.categoryCode || categories[0]?.code || 'manutencao'
  );
  const [waterType, setWaterType] = useState<WaterTypeFilter>(initial?.waterType || 'both');
  const [frequency, setFrequency] = useState<RoutineFrequency>(initial?.frequency || 'Semanal');
  const [defaultDetail, setDefaultDetail] = useState(initial?.defaultDetail || '');
  const [defaultNotes, setDefaultNotes] = useState(initial?.defaultNotes || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Informe o título do modelo.');
      return;
    }
    onSave({
      id: initial?.id,
      title: trimmed,
      categoryCode,
      waterType,
      frequency,
      defaultDetail: defaultDetail.trim(),
      defaultNotes: defaultNotes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Tipo de água">
        {(['freshwater', 'saltwater', 'both'] as const).map((wt) => {
          const active = waterType === wt;
          return (
            <button
              key={wt}
              type="button"
              aria-pressed={active}
              onClick={() => setWaterType(wt)}
              className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {wt === 'freshwater' ? 'Doce' : wt === 'saltwater' ? 'Salgada' : 'Ambos'}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1 min-w-0">
        <label
          className={`text-[12px] font-medium ${
            error && !title.trim() ? 'text-light-error' : 'text-light-on-surface-variant'
          }`}
        >
          Título do modelo <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={Boolean(error && !title.trim())}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Limpeza do vidro frontal"
          className={`w-full rounded-[12px] border px-3 py-2 text-[13px] text-light-on-surface focus:ring-1 ${
            error && !title.trim()
              ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
              : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
          }`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Categoria
          </label>
          <select
            value={categoryCode}
            onChange={(e) => setCategoryCode(e.target.value)}
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.code}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Frequência
          </label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as RoutineFrequency)}
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            {FREQUENCY_OPTIONS.map((freq) => (
              <option key={freq} value={freq}>
                {freq}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Detalhe / Dosagem padrão
        </label>
        <input
          type="text"
          value={defaultDetail}
          onChange={(e) => setDefaultDetail(e.target.value)}
          placeholder="Ex: 5 ml ou água descansada"
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Observações padrão
        </label>
        <textarea
          rows={2}
          value={defaultNotes}
          onChange={(e) => setDefaultNotes(e.target.value)}
          placeholder="Ex: Desligar filtro antes de iniciar..."
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}
