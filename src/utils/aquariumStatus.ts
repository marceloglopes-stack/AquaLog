import { MeasurementRecord, ParameterConfig, RoutineRecord } from '../types/aqualog';
import { getTodayKey } from './date';
import { isValueInRange } from './number';
import { getRoutineStatusOnDate } from './routineSchedule';

export interface AquariumComputedStatus {
  label: string;
  tone: 'success' | 'warning';
  reason: 'parameter' | 'overdue-measurement' | 'overdue-routine' | 'ok';
}

export function computeAquariumStatus(
  aquarium: {
    id: string;
    parameters: ParameterConfig[];
    alertOutOfRange: boolean;
  },
  measurements: MeasurementRecord[],
  routines: RoutineRecord[],
  dateKey: string = getTodayKey()
): AquariumComputedStatus {
  // 1. Parameter out of range (only when alerts are enabled for the aquarium)
  if (aquarium.alertOutOfRange) {
    const tankMeasurements = measurements
      .filter((m) => m.tankId === aquarium.id)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

    const hasOutOfRange = aquarium.parameters.some((param) => {
      if (typeof param.min !== 'number' || typeof param.max !== 'number') {
        return false;
      }
      const latestForParam = tankMeasurements.find(
        (m) => m.values && m.values[param.name] !== undefined && m.values[param.name] !== ''
      );
      if (!latestForParam) return false;
      return !isValueInRange(latestForParam.values[param.name], param);
    });

    if (hasOutOfRange) {
      return { label: 'Fora da faixa', tone: 'warning', reason: 'parameter' };
    }
  }

  // 2. Overdue routines (pending routines strictly due today stay 'Estável')
  const overdueRoutines = routines.filter(
    (r) => r.tankId === aquarium.id && getRoutineStatusOnDate(r, dateKey, dateKey) === 'overdue'
  );

  if (overdueRoutines.some((r) => r.category === 'medicao')) {
    return { label: 'Medir hoje', tone: 'warning', reason: 'overdue-measurement' };
  }

  if (overdueRoutines.length > 0) {
    return { label: 'Rotina atrasada', tone: 'warning', reason: 'overdue-routine' };
  }

  // 3. Everything in range and no overdue routines
  return { label: 'Estável', tone: 'success', reason: 'ok' };
}
