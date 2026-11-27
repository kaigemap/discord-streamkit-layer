/**
 * Preset Registry
 *
 * Presets describe intent. The generator turns these descriptors into the
 * smallest set of CSS overrides needed for the selected look.
 */

export const PRESETS = [
  {
    id: 'default',
    name: 'Discord Default',
    style: 'default',
    // Corner radius the preset is designed around. Applied when the user picks the
    // preset; the radius slider stays free to override it afterwards.
    defaultBorderRadius: 50
  },
  {
    id: 'circle',
    name: 'Circle',
    style: 'circle',
    defaultBorderRadius: 50
  },
  {
    id: 'actor',
    name: 'Actor',
    style: 'actor',
    defaultBorderRadius: 8
  },
  {
    id: 'portrait',
    name: 'Portrait',
    style: 'portrait',
    defaultBorderRadius: 0
  }
];

// Backward compatibility
export const THEMES = PRESETS;
