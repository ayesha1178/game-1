export const SKIN_TONES = [
  { id: 'fair', label: 'Fair', color: '#E8C5B0', shadow: '#C89B82' },
  { id: 'lightOlive', label: 'Light Olive', color: '#D7B094', shadow: '#B5886A' },
  { id: 'warmTan', label: 'Warm Tan', color: '#C08E6B', shadow: '#9B6B4B' },
  { id: 'brown', label: 'Brown', color: '#946243', shadow: '#71462C' },
  { id: 'deep', label: 'Deep', color: '#643E29', shadow: '#482B1B' },
];

export const HAIR_COLORS = [
  { id: 'darkBrown', label: 'Dark Brown', color: '#2B1E17' },
  { id: 'black', label: 'Black', color: '#141416' },
  { id: 'chestnut', label: 'Chestnut', color: '#5A3825' },
  { id: 'auburn', label: 'Auburn', color: '#6E321F' },
  { id: 'dirtyBlonde', label: 'Dark Blonde', color: '#8C6F47' },
];

export const HAIR_STYLES = [
  { id: 'textured', label: 'Short Textured' },
  { id: 'slicked', label: 'Side Part' },
  { id: 'curly', label: 'Soft Crop' },
  { id: 'cropped', label: 'Close Buzz' },
];

export const FACIAL_HAIR = [
  { id: 'clean', label: 'Clean Shaven' },
  { id: 'stubble', label: 'Light Stubble' },
  { id: 'trimmed', label: 'Trimmed Beard' },
];

export const SHIRT_COLORS = [
  { id: 'sky', label: 'Light Blue', color: '#A9C4DC' },
  { id: 'white', label: 'Crisp White', color: '#E6EAEF' },
  { id: 'slate', label: 'Slate Blue', color: '#6E88A4' },
  { id: 'sage', label: 'Muted Sage', color: '#8EA197' },
  { id: 'blush', label: 'Pale Lavender', color: '#C5BDD0' },
];

export const TROUSER_COLORS = [
  { id: 'charcoal', label: 'Charcoal', color: '#3C3E42' },
  { id: 'navy', label: 'Midnight Navy', color: '#263042' },
  { id: 'taupe', label: 'Warm Taupe', color: '#5B534B' },
  { id: 'black', label: 'Obsidian', color: '#1C1E22' },
];

export const SHOE_COLORS = [
  { id: 'espresso', label: 'Espresso Brown', color: '#3E261B' },
  { id: 'cognac', label: 'Cognac', color: '#703D21' },
  { id: 'black', label: 'Polished Black', color: '#18181A' },
];

export const EYE_COLORS = [
  { id: 'hazel', label: 'Hazel Brown', color: '#5B3E28' },
  { id: 'darkBrown', label: 'Dark Brown', color: '#2B1B12' },
  { id: 'blue', label: 'Steel Blue', color: '#4B7496' },
  { id: 'green', label: 'Green', color: '#4E7052' },
  { id: 'grey', label: 'Slate Grey', color: '#69727A' },
];

export const DEFAULT_CUSTOMIZATION = {
  skinTone: 'lightOlive',
  hairStyle: 'textured',
  hairColor: 'darkBrown',
  facialHair: 'stubble',
  shirtColor: 'sky',
  trouserColor: 'charcoal',
  shoeColor: 'espresso',
  glasses: false,
  watch: true,
  eyeColor: 'hazel',
};

export const getColorById = (list, id, fallback = '#888888') =>
  list.find((x) => x.id === id)?.color ?? fallback;

/**
 * Validates any persisted customization object so stale/corrupt localStorage values
 * never produce missing materials or invisible body parts.
 */
export function sanitizeCustomization(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validId = (list, val, def) => (list.some((x) => x.id === val) ? val : def);
  return {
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
