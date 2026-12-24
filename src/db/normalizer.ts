import {
  AquaLogState,
  Aquarium,
  InhabitantRecord,
  MeasurementRecord,
  RoutineRecord,
} from '../types/aqualog';
import { INITIAL_STATE, resolveAquariumImageUrl } from '../data/seedData';
import { sanitizeImageUrl } from '../utils/url';

export type CoreStateShape = Partial<AquaLogState> & {
  aquariums: Aquarium[];
  routines: RoutineRecord[];
  measurements: MeasurementRecord[];
  inhabitants: InhabitantRecord[];
};

export function isValidCoreStateObject(value: unknown): value is CoreStateShape {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    Array.isArray(candidate.aquariums) &&
    Array.isArray(candidate.routines) &&
    Array.isArray(candidate.measurements) &&
    Array.isArray(candidate.inhabitants)
  );
}

export function normalizeState(raw: CoreStateShape): AquaLogState {
  return {
    aquariums: raw.aquariums.map((tank) => ({
      ...tank,
      imageUrl: sanitizeImageUrl(resolveAquariumImageUrl(tank.imageUrl)),
    })),
    routines: raw.routines.map((r) => ({
      ...r,
      frequency:
        (r.frequency as string) === 'A cada 3 dias' ? 'Customizada' : r.frequency,
      startDate:
        typeof r.startDate === 'string' && r.startDate ? r.startDate : undefined,
    })),
    measurements: raw.measurements,
    inhabitants: raw.inhabitants,
    tankStyles:
      Array.isArray(raw.tankStyles) && raw.tankStyles.length > 0
        ? raw.tankStyles
        : INITIAL_STATE.tankStyles,
    parameterTemplates:
      Array.isArray(raw.parameterTemplates) && raw.parameterTemplates.length > 0
        ? raw.parameterTemplates
        : INITIAL_STATE.parameterTemplates,
    units:
      Array.isArray(raw.units) && raw.units.length > 0 ? raw.units : INITIAL_STATE.units,
    routineCategories:
      Array.isArray(raw.routineCategories) && raw.routineCategories.length > 0
        ? raw.routineCategories.map((cat) => ({
            ...cat,
            tone: (cat.tone as string) === 'secondary' ? 'amber' : cat.tone,
          }))
        : INITIAL_STATE.routineCategories,
    routineTemplates:
      Array.isArray(raw.routineTemplates) && raw.routineTemplates.length > 0
        ? raw.routineTemplates.map((tpl) => ({
            ...tpl,
            frequency:
              (tpl.frequency as string) === 'A cada 3 dias'
                ? 'Customizada'
                : tpl.frequency,
          }))
        : INITIAL_STATE.routineTemplates,
  };
}
