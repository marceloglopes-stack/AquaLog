import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  ChevronRight,
  Gauge,
  Layers,
  Plus,
  Ruler,
} from 'lucide-react';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { useAquaLog } from '../context/AquaLogContext';
import { UnitCategory, WaterTypeFilter } from '../types/aqualog';
import { TankStyleForm } from './registries/forms/TankStyleForm';
import { ParameterTemplateForm } from './registries/forms/ParameterTemplateForm';
import { UnitForm } from './registries/forms/UnitForm';
import { RoutineCategoryForm } from './registries/forms/RoutineCategoryForm';
import { RoutineTemplateForm } from './registries/forms/RoutineTemplateForm';
import { TankStylesList } from './registries/lists/TankStylesList';
import { ParameterTemplatesList } from './registries/lists/ParameterTemplatesList';
import { UnitsList } from './registries/lists/UnitsList';
import {
  RoutinesRegistryList,
  RoutineSubTab,
} from './registries/lists/RoutinesRegistryList';

type SectionId = 'styles' | 'parameters' | 'units' | 'routines';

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

  const closeForm = () => setFormModal(null);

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
      return item.symbol.toLowerCase().includes(q) || item.name.toLowerCase().includes(q);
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
      <TankStylesList
        items={filteredStyles}
        search={search}
        onSearchChange={setSearch}
        waterFilter={waterFilter}
        onWaterFilterChange={setWaterFilter}
        onEdit={(id) => openForm('styles', id)}
      />,
      addBtn
    );
  } else if (route.section === 'parameters') {
    listView = renderShell(
      'Parâmetros padrão',
      `${filteredParams.length} de ${state.parameterTemplates.length} parâmetros`,
      () => setRoute({ kind: 'hub' }),
      <ParameterTemplatesList
        items={filteredParams}
        search={search}
        onSearchChange={setSearch}
        waterFilter={waterFilter}
        onWaterFilterChange={setWaterFilter}
        onEdit={(id) => openForm('parameters', id)}
      />,
      addBtn
    );
  } else if (route.section === 'units') {
    listView = renderShell(
      'Unidades de medida',
      `${filteredUnits.length} de ${state.units.length} unidades`,
      () => setRoute({ kind: 'hub' }),
      <UnitsList
        items={filteredUnits}
        search={search}
        onSearchChange={setSearch}
        unitFilter={unitFilter}
        onUnitFilterChange={setUnitFilter}
        onEdit={(id) => openForm('units', id)}
      />,
      addBtn
    );
  } else {
    listView = renderShell(
      'Rotinas',
      'Categorias e modelos reutilizáveis',
      () => setRoute({ kind: 'hub' }),
      <RoutinesRegistryList
        subTab={routineSubTab}
        onSubTabChange={(tab) => {
          setRoutineSubTab(tab);
          setSearch('');
          setWaterFilter('all');
        }}
        totalCategories={state.routineCategories.length}
        totalTemplates={state.routineTemplates.length}
        categories={filteredCategories}
        allCategories={state.routineCategories}
        templates={filteredTemplates}
        search={search}
        onSearchChange={setSearch}
        waterFilter={waterFilter}
        onWaterFilterChange={setWaterFilter}
        onEditCategory={(id) => openForm('routines', id, 'categories')}
        onEditTemplate={(id) => openForm('routines', id, 'templates')}
      />,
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
