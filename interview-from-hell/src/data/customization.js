export const SKIN_TONES = [
  { id: 'warmWheat', label: 'Warm Wheat', color: '#C99874', shadow: '#9E7051' },
  { id: 'lightOlive', label: 'Light Olive', color: '#D7B094', shadow: '#B5886A' },
  { id: 'mediumIndian', label: 'Medium Warm', color: '#B07B56', shadow: '#855739' },
  { id: 'richBrown', label: 'Rich Brown', color: '#8C5A3C', shadow: '#633D26' },
  { id: 'deep', label: 'Deep Espresso', color: '#5E3A26', shadow: '#412516' },
];

export const FACE_PRESETS = [
  { id: 'oval', label: 'Natural Oval', jawScale: 0.86, cheekScale: 0.94, browHeight: 0.036, noseScale: 1.0 },
  { id: 'angular', label: 'Defined Jaw', jawScale: 0.93, cheekScale: 0.92, browHeight: 0.035, noseScale: 0.98 },
  { id: 'soft', label: 'Soft Youthful', jawScale: 0.81, cheekScale: 0.98, browHeight: 0.038, noseScale: 0.94 },
  { id: 'broad', label: 'Broad Classic', jawScale: 0.95, cheekScale: 1.0, browHeight: 0.034, noseScale: 1.05 },
];

export const EYE_COLORS = [
  { id: 'darkBrown', label: 'Dark Brown', color: '#261710' },
  { id: 'hazel', label: 'Warm Hazel', color: '#583A22' },
  { id: 'amber', label: 'Amber Brown', color: '#784E29' },
  { id: 'grey', label: 'Slate Grey', color: '#5C6670' },
  { id: 'green', label: 'Deep Green', color: '#3F5D46' },
];

export const HAIR_COLORS = [
  { id: 'black', label: 'Natural Black', color: '#141315' },
  { id: 'espresso', label: 'Dark Espresso', color: '#261B15' },
  { id: 'darkBrown', label: 'Dark Brown', color: '#3B281D' },
  { id: 'chestnut', label: 'Chestnut', color: '#5A3825' },
];

export const HAIR_STYLES = [
  { id: 'textured', label: 'Short Textured' },
  { id: 'slicked', label: 'Executive Part' },
  { id: 'curly', label: 'Natural Wave' },
  { id: 'cropped', label: 'Clean Taper' },
];

export const FACIAL_HAIR = [
  { id: 'stubble', label: 'Light Stubble' },
  { id: 'clean', label: 'Clean Shaven' },
  { id: 'trimmed', label: 'Trimmed Beard' },
];

export const SHIRT_COLORS = [
  { id: 'sky', label: 'Light Blue', color: '#A5C1DC' },
  { id: 'white', label: 'Crisp White', color: '#ECEFF2' },
  { id: 'ice', label: 'Pale Ice', color: '#C9D8E6' },
  { id: 'slate', label: 'Slate Blue', color: '#6E88A4' },
  { id: 'charcoal', label: 'Muted Slate', color: '#555E6B' },
];

export const TROUSER_COLORS = [
  { id: 'charcoal', label: 'Charcoal', color: '#34373D' },
  { id: 'navy', label: 'Deep Navy', color: '#212938' },
  { id: 'obsidian', label: 'Obsidian', color: '#181A1F' },
  { id: 'taupe', label: 'Warm Grey', color: '#56514B' },
];

export const SHOE_COLORS = [
  { id: 'espresso', label: 'Espresso Brown', color: '#3A2319' },
  { id: 'black', label: 'Polished Black', color: '#161618' },
  { id: 'cognac', label: 'Cognac Leather', color: '#6B3B21' },
];

export const DEFAULT_CUSTOMIZATION = {
  facePreset: 'oval',
  skinTone: 'mediumIndian',
  hairStyle: 'textured',
  hairColor: 'black',
  facialHair: 'stubble',
  shirtColor: 'sky',
  trouserColor: 'charcoal',
  shoeColor: 'espresso',
  eyeColor: 'darkBrown',
  glasses: false,
  watch: true,
};

export const getColorById = (list, id, fallback = '#888888') =>
  list.find((x) => x.id === id)?.color ?? fallback;

export const getPresetById = (list, id) =>
  list.find((x) => x.id === id) ?? list[0];

export function sanitizeCustomization(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validId = (list, val, def) => (list.some((x) => x.id === val) ? val : def);
  return {
    facePreset: validId(FACE_PRESETS, src.facePreset, DEFAULT_CUSTOMIZATION.facePreset),
    skinTone: validId(SKIN_TONES, src.skinTone, DEFAULT_CUSTOMIZATION.skinTone),
    hairStyle: validId(HAIR_STYLES, src.hairStyle, DEFAULT_CUSTOMIZATION.hairStyle),
    hairColor: validId(HAIR_COLORS, src.hairColor, DEFAULT_CUSTOMIZATION.hairColor),
    facialHair: validId(FACIAL_HAIR, src.facialHair, DEFAULT_CUSTOMIZATION.facialHair),
    shirtColor: validId(SHIRT_COLORS, src.shirtColor, DEFAULT_CUSTOMIZATION.shirtColor),
    trouserColor: validId(TROUSER_COLORS, src.trouserColor, DEFAULT_CUSTOMIZATION.trouserColor),
    shoeColor: validId(SHOE_COLORS, src.shoeColor, DEFAULT_CUSTOMIZATION.shoeColor),
    eyeColor: validId(EYE_COLORS, src.eyeColor, DEFAULT_CUSTOMIZATION.eyeColor),
    glasses: Boolean(src.glasses),
    watch: src.watch === undefined ? DEFAULT_CUSTOMIZATION.watch : Boolean(src.watch),
  };
}
