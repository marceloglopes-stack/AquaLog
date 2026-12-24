import {
  Droplets,
  FlaskConical,
  Scissors,
  Sparkles,
  Thermometer,
  Wrench,
} from 'lucide-react';
import {
  RoutineFrequency,
  RoutineIconKey,
  RoutineTone,
  UnitCategory,
  WaterTypeFilter,
} from '../../types/aqualog';

export const WATER_FILTER_LABELS: Record<WaterTypeFilter, string> = {
  freshwater: 'Água doce',
  saltwater: 'Água salgada',
  both: 'Ambos',
};

export const UNIT_CAT_LABELS: Record<UnitCategory, string> = {
  parametro: 'Parâmetro',
  dosagem: 'Dosagem',
  geral: 'Geral',
};

export const FREQUENCY_OPTIONS: RoutineFrequency[] = [
  'Diária',
  'Semanal',
  'Quinzenal',
  'Mensal',
  'Customizada',
];

export const ICON_OPTIONS: {
  key: RoutineIconKey;
  label: string;
  Icon: typeof Sparkles;
}[] = [
  { key: 'sparkles', label: 'Limpeza', Icon: Sparkles },
  { key: 'flask', label: 'Dosagem', Icon: FlaskConical },
  { key: 'droplets', label: 'Medição', Icon: Droplets },
  { key: 'wrench', label: 'Equipamento', Icon: Wrench },
  { key: 'thermometer', label: 'Temperatura', Icon: Thermometer },
  { key: 'scissors', label: 'Poda', Icon: Scissors },
];

export const TONE_OPTIONS: { key: RoutineTone; label: string; swatchClass: string }[] = [
  { key: 'primary', label: 'Azul', swatchClass: 'bg-light-primary' },
  { key: 'amber', label: 'Âmbar', swatchClass: 'bg-warning' },
  { key: 'tertiary', label: 'Vinho', swatchClass: 'bg-light-tertiary' },
  { key: 'success', label: 'Verde', swatchClass: 'bg-success' },
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
