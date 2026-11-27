import type { PresetId } from '../../state/types';
import { actorPreset } from './actor';
import { circlePreset } from './circle';
import { defaultPreset } from './default';
import { portraitPreset } from './portrait';
import type { PresetModule } from './types';

export const PRESETS: Record<PresetId, PresetModule> = {
  default: defaultPreset,
  circle: circlePreset,
  actor: actorPreset,
  portrait: portraitPreset
};

export const PRESET_IDS: readonly PresetId[] = ['default', 'circle', 'actor', 'portrait'];
