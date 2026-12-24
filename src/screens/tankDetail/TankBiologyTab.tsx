import { Sprout } from 'lucide-react';
import { Aquarium, InhabitantRecord } from '../../types/aqualog';

interface TankBiologyTabProps {
  aquarium: Aquarium;
  inhabitants: InhabitantRecord[];
  bioFilter: string;
  onChangeBioFilter: (filter: string) => void;
  onNewInhabitant: () => void;
  onEditInhabitant: (item: InhabitantRecord) => void;
}

function bioBadgeClass(tone: InhabitantRecord['badgeTone']): string {
  switch (tone) {
    case 'success':
      return 'bg-success-container text-on-success-container';
    case 'warning':
      return 'bg-warning-container text-on-warning-container';
    case 'secondary':
      return 'bg-light-secondary-container text-light-on-secondary-container';
    default:
      return 'bg-light-surface-container-low text-light-on-surface-variant';
  }
}

function bioIconBoxClass(tone?: InhabitantRecord['iconTone']): string {
  switch (tone) {
    case 'tertiary':
      return 'bg-light-tertiary-container text-light-on-tertiary-container';
    case 'success':
      return 'bg-success-container text-on-success-container';
    default:
      return 'bg-light-secondary-container text-light-on-secondary-container';
  }
}

export function TankBiologyTab({
  aquarium,
  inhabitants,
  bioFilter,
  onChangeBioFilter,
  onNewInhabitant,
  onEditInhabitant,
}: TankBiologyTabProps) {
  const isMarine = aquarium.waterType === 'saltwater';
  const fishItems = inhabitants.filter((i) => i.kind === 'fish');
  const invertItems = inhabitants.filter((i) => i.kind === 'inverts');
  const floraItems = inhabitants.filter((i) => i.kind === 'flora');
  const coralItems = inhabitants.filter((i) => i.kind === 'coral');
  const cleanupItems = inhabitants.filter((i) => i.kind === 'cleanup');

  const faunaTotalIndividuals = [...fishItems, ...invertItems, ...cleanupItems].reduce(
    (sum, item) => sum + (item.countNumeric || 1),
    0
  );
  const fishTotalIndividuals = fishItems.reduce(
    (sum, item) => sum + (item.countNumeric || 1),
    0
  );
  const cleanupTotalIndividuals = cleanupItems.reduce(
    (sum, item) => sum + (item.countNumeric || 1),
    0
  );

  const visibleInhabitants =
    bioFilter === 'all' ? inhabitants : inhabitants.filter((i) => i.kind === bioFilter);

  const showPrimarySection =
    bioFilter === 'all' ||
    (isMarine ? bioFilter === 'coral' : bioFilter === 'fish' || bioFilter === 'inverts');
  const showSecondarySection =
    bioFilter === 'all' ||
    (isMarine ? bioFilter === 'fish' || bioFilter === 'cleanup' : bioFilter === 'flora');

  const filterButtons = isMarine
    ? [
        { id: 'all', label: `Todos (${inhabitants.length})` },
        { id: 'coral', label: `Corais (${coralItems.length})` },
        { id: 'fish', label: `Peixes (${fishItems.length})` },
        { id: 'cleanup', label: `Equipe limpeza (${cleanupItems.length})` },
      ]
    : [
        { id: 'all', label: `Todos (${inhabitants.length})` },
        { id: 'fish', label: `Peixes (${fishItems.length})` },
        { id: 'inverts', label: `Invertebrados (${invertItems.length})` },
        { id: 'flora', label: `Plantas (${floraItems.length})` },
      ];

  const renderInhabitantCard = (item: InhabitantRecord) => (
    <article
      key={item.id}
      role="button"
      tabIndex={0}
      onClick={() => onEditInhabitant(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEditInhabitant(item);
        }
      }}
      className="cursor-pointer transition-colors hover:border-light-primary rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 md:p-4 flex flex-col gap-2.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${bioIconBoxClass(
              item.iconTone
            )}`}
          >
            {item.kind === 'flora' ? (
              <Sprout className="w-5 h-5" />
            ) : (
              <span className="font-mono text-[12px] font-semibold tabular-nums">
                {item.qtyOrTag}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h4 className="font-headline text-[14px] leading-[20px] font-semibold text-light-on-surface truncate">
              {item.name}
            </h4>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant italic truncate">
              {item.scientificOrPosition}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium whitespace-nowrap ${bioBadgeClass(
            item.badgeTone
          )}`}
        >
          {item.badgeText}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-surface-container text-[13px] text-light-on-surface-variant">
        <span className="truncate">{item.specsText}</span>
        <span
          className={`shrink-0 text-[12px] font-medium tabular-nums ${
            item.statusTone === 'primary' ? 'text-light-primary' : 'text-success'
          }`}
        >
          {item.statusOrDate}
        </span>
      </div>
    </article>
  );

  return (
    <div role="tabpanel" className="flex flex-col gap-4">
      <div className="py-1 border-b border-light-surface-container-high flex items-center justify-between gap-2">
        <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
          {isMarine ? 'Corais e habitantes' : 'Habitantes e plantas'}
        </h2>
        <button
          type="button"
          onClick={onNewInhabitant}
          className="text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
        >
          + Novo habitante
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col items-center text-center gap-0.5">
          <span className="text-[12px] font-medium text-light-on-surface-variant">
            {isMarine ? 'Corais' : 'Fauna'}
          </span>
          <span className="font-mono text-[20px] font-semibold text-light-on-surface tabular-nums">
            {isMarine ? coralItems.length : faunaTotalIndividuals}
          </span>
          <span className="text-[11px] text-light-on-surface-variant">
            {isMarine
              ? 'SPS • LPS • Mole'
              : `${fishItems.length + invertItems.length} espécies`}
          </span>
        </div>

        <div className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col items-center text-center gap-0.5">
          <span className="text-[12px] font-medium text-light-on-surface-variant">
            {isMarine ? 'Fauna' : 'Plantas'}
          </span>
          <span className="font-mono text-[20px] font-semibold text-light-on-surface tabular-nums">
            {isMarine ? faunaTotalIndividuals : floraItems.length}
          </span>
          <span className="text-[11px] text-light-on-surface-variant">
            {isMarine
              ? `${fishTotalIndividuals} peixes • ${cleanupTotalIndividuals} inv.`
              : '3 zonas'}
          </span>
        </div>

        <div className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col items-center text-center gap-0.5">
          <span className="text-[12px] font-medium text-light-on-surface-variant">
            {aquarium.bioloadLabel || 'Saúde'}
          </span>
          <span className="font-mono text-[20px] font-semibold text-light-on-surface tabular-nums">
            {aquarium.bioloadValue || '100%'}
          </span>
          <span className="text-[11px] font-medium text-success">
            {aquarium.bioloadStatus || 'Equilibrada'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoria">
        {filterButtons.map((btn) => {
          const active = bioFilter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeBioFilter(btn.id)}
              className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary border-transparent'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {showPrimarySection && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-[15px] font-semibold text-light-on-surface">
              {isMarine
                ? 'Corais (SPS, LPS e moles)'
                : 'Fauna (peixes e invertebrados)'}
            </h3>
            <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
              {isMarine
                ? `${coralItems.length} colônias`
                : `${faunaTotalIndividuals} ind.`}
            </span>
          </div>
          <div className="flex flex-col gap-2.5">
            {(isMarine
              ? visibleInhabitants.filter((i) => i.kind === 'coral')
              : visibleInhabitants.filter(
                  (i) => i.kind === 'fish' || i.kind === 'inverts'
                )
            ).map(renderInhabitantCard)}
          </div>
        </div>
      )}

      {showSecondarySection && (
        <div className="flex flex-col gap-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-[15px] font-semibold text-light-on-surface">
              {isMarine ? 'Peixes e equipe de limpeza' : 'Flora (plantas aquáticas)'}
            </h3>
            <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
              {isMarine
                ? `${faunaTotalIndividuals} ind.`
                : `${floraItems.length} espécies`}
            </span>
          </div>
          <div className="flex flex-col gap-2.5">
            {(isMarine
              ? visibleInhabitants.filter(
                  (i) => i.kind === 'fish' || i.kind === 'cleanup'
                )
              : visibleInhabitants.filter((i) => i.kind === 'flora')
            ).map(renderInhabitantCard)}
          </div>
        </div>
      )}
    </div>
  );
}
