// Maria's own foods, one tap = logged into the meal slot she opened.
// Quantities are hers: chicken 150 g raw, rice 150 g cooked, potato 150 g
// cooked. Kcal/protein come from her food database; chicken-raw has no
// database values yet, so it is labeled unknown instead of inventing numbers.
export const ONE_TAP_PRESETS: {
  id: string; src: string; label: string; detail: string;
  items: { foodId: string; grams: number }[]; slots: string[];
  // True when part of the preset (milk, Semmel) has no database macros:
  // the card shows the known part plus «+ άγνωστα», never a fake total.
  hasUnknown?: boolean;
}[] = [
  // Maria's usual options (2026-12-17), first in pre/post-gym slots.
  // Quantities are existing database defaults: egg 100 g, egg white 150 g,
  // feta 30 g, rice flour 50 g. Milk 200 g and Semmel 60 g (bread default)
  // are shown on the cards for her to correct; their macros are unknown.
  { id: 'eggs', src: '/images/foods/eggs.jpg', label: 'Αυγά', detail: '100 g', items: [{ foodId: 'egg', grams: 100 }], slots: ['pre', 'dinner'] },
  { id: 'egg-whites', src: '/images/foods/egg-whites.jpg', label: 'Ασπράδια', detail: '150 g', items: [{ foodId: 'egg-white', grams: 150 }], slots: ['pre', 'dinner'] },
  { id: 'feta', src: '/images/foods/feta.jpg', label: 'Φέτα', detail: '30 g', items: [{ foodId: 'feta', grams: 30 }], slots: ['pre', 'dinner'] },
  { id: 'rice-flour-milk', src: '/images/foods/rice-flour-milk.jpg', label: 'Ρυζάλευρο με γάλα', detail: '50 g + 200 g γάλα', items: [{ foodId: 'rice-flour', grams: 50 }, { foodId: 'milk', grams: 200 }], slots: ['lunch', 'pre'], hasUnknown: true },
  { id: 'semmel-egg', src: '/images/foods/semmel-egg.jpg', label: 'Σεμελ με αυγό', detail: '1 σεμελ + 1 αυγό', items: [{ foodId: 'semmel', grams: 60 }, { foodId: 'egg', grams: 55 }], slots: ['pre'], hasUnknown: true },
  { id: 'protein', src: '/images/foods/protein-shake.jpg', label: 'Η πρωτεΐνη μου', detail: '30 g', items: [{ foodId: 'protein-powder', grams: 30 }], slots: ['snack'] },
  { id: 'yogurt', src: '/images/foods/yogurt.jpg', label: 'Το γιαούρτι μου', detail: '200 g', items: [{ foodId: 'yogurt', grams: 200 }], slots: ['snack'] },
  { id: 'chicken-raw', src: '/images/foods/chicken-raw.jpg', label: 'Κοτόπουλο ωμό', detail: '150 g', items: [{ foodId: 'chicken-raw', grams: 150 }], slots: ['lunch'] },
  { id: 'rice', src: '/images/foods/rice-cooked.jpg', label: 'Ρύζι βρασμένο', detail: '150 g', items: [{ foodId: 'rice', grams: 150 }], slots: ['lunch'] },
  { id: 'potato', src: '/images/foods/potato-cooked.jpg', label: 'Πατάτα βρασμένη', detail: '150 g', items: [{ foodId: 'potato', grams: 150 }], slots: ['lunch'] },
  { id: 'salmon', src: '/images/foods/salmon.jpg', label: 'Σολομός', detail: '150 g', items: [{ foodId: 'salmon', grams: 150 }], slots: ['lunch', 'dinner'] },
  { id: 'chicken-rice', src: '/images/foods/chicken-rice.jpg', label: 'Κοτόπουλο + ρύζι', detail: '150 g ωμό + 150 g βρασμένο', items: [{ foodId: 'chicken-raw', grams: 150 }, { foodId: 'rice', grams: 150 }], slots: ['dinner'], hasUnknown: true },
  { id: 'chicken-potato', src: '/images/foods/chicken-potato.jpg', label: 'Κοτόπουλο + πατάτα', detail: '150 g ωμό + 150 g βρασμένη', items: [{ foodId: 'chicken-raw', grams: 150 }, { foodId: 'potato', grams: 150 }], slots: ['dinner'], hasUnknown: true },
  { id: 'eggs-feta', src: '/images/foods/egg-whites-feta.jpg', label: 'Ασπράδια & φέτα', detail: '150 g + 40 g', items: [{ foodId: 'egg-white', grams: 150 }, { foodId: 'feta', grams: 40 }], slots: ['dinner', 'pre'] },
];

// Maria: foods she uses most often rise to the top so she finds them fast.
// Score = recorded usage (carlito_food_usage) summed over the preset's
// foods. Ties break by slot relevance (dinner suggestions / slot match),
// then by the curated order above.
const DINNER_FIRST = ['salmon', 'chicken-rice', 'chicken-potato', 'eggs-feta'];
export function sortPresetsByFrequency(
  counts: Record<string, number>,
  slotKind: string,
): (typeof ONE_TAP_PRESETS)[number][] {
  const relevance = (preset: (typeof ONE_TAP_PRESETS)[number]) => {
    if (slotKind === 'dinner') {
      const i = DINNER_FIRST.indexOf(preset.id);
      return i >= 0 ? i : DINNER_FIRST.length + (preset.slots.includes(slotKind) ? 0 : 1);
    }
    return preset.slots.includes(slotKind) ? 0 : 1;
  };
  return ONE_TAP_PRESETS
    .map((preset, idx) => ({
      preset,
      idx,
      score: preset.items.reduce((sum, it) => sum + (counts[it.foodId] ?? 0), 0),
      rel: relevance(preset),
    }))
    .sort((a, b) => b.score - a.score || a.rel - b.rel || a.idx - b.idx)
    .map((x) => x.preset);
}
