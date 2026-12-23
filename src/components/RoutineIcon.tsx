import {
  Droplets,
  FlaskConical,
  Scissors,
  Sparkles,
  Thermometer,
  Wrench,
} from 'lucide-react';
import {
  RoutineCategory,
  RoutineIconKey,
  RoutineTone,
} from '../types/aqualog';
import { useAquaLog } from '../context/AquaLogContext';

interface RoutineIconProps {
  category: RoutineCategory;
  urgent?: boolean;
  size?: 'sm' | 'md';
}

const ICON_COMPONENTS: Record<RoutineIconKey, typeof Sparkles> = {
  droplets: Droplets,
  flask: FlaskConical,
  sparkles: Sparkles,
  wrench: Wrench,
  thermometer: Thermometer,
  scissors: Scissors,
};

const TONE_CLASSES: Record<RoutineTone, string> = {
  primary: 'bg-light-surface-container-low text-light-primary',
  amber: 'bg-warning-container text-on-warning-container',
  tertiary: 'bg-light-tertiary-container text-light-on-tertiary-container',
  success: 'bg-success-container text-on-success-container',
};

export function RoutineIcon({ category, urgent = false, size = 'md' }: RoutineIconProps) {
  const { state } = useAquaLog();
  const sizeClass = size === 'sm' ? 'w-9 h-9 rounded-[10px]' : 'w-9 h-9 rounded-[12px]';
  const matched = state.routineCategories.find((c) => c.code === category);

  if (urgent) {
    return (
      <div
        className={`${sizeClass} bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Droplets className="w-5 h-5" />
      </div>
    );
  }

  if (matched) {
    const Icon = ICON_COMPONENTS[matched.iconKey] || Sparkles;
    const toneClass = TONE_CLASSES[matched.tone] || TONE_CLASSES.primary;
    return (
      <div
        className={`${sizeClass} ${toneClass} flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Icon className="w-5 h-5" />
      </div>
    );
  }

  if (category === 'medicao') {
    return (
      <div
        className={`${sizeClass} bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Droplets className="w-5 h-5" />
      </div>
    );
  }

  if (category === 'fertilizacao') {
    return (
      <div
        className={`${sizeClass} bg-warning-container text-on-warning-container flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <FlaskConical className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Sparkles className="w-5 h-5" />
    </div>
  );
}
