import type { FoodItem } from '@/types';
import { getDefaultFoodGrams, type MealSlotKind } from '@/data/nutritionDefaults';

export interface ParsedFoodMatch {
  foodId: string;
  foodName: string;
  grams: number;
  sourceSegment: string;
  slot?: Exclude<MealSlotKind, 'custom'>;
}

export interface MealTextParseResult {
  matched: ParsedFoodMatch[];
  unmatched: string[];
}

export function normalizeGreekText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ς/g, 'σ')
    .replace(/[^\p{L}\p{N}.,/:+\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface FoodRule {
  foodId: string;
  unitGrams?: number;
  unitWords?: string[];
  aliases: string[];
}

const DEFAULT_FOOD_RULES: FoodRule[] = [
  { foodId: 'egg-white', unitGrams: 35, unitWords: ['ασπραδι', 'ασπραδια', 'τεμ'], aliases: ['ασπραδια αυγου', 'ασπραδι αυγου', 'ασπραδια', 'ασπραδι', 'egg white', 'egg whites'] },
  { foodId: 'egg', unitGrams: 55, unitWords: ['αυγο', 'αυγα', 'τεμ'], aliases: ['αυγο ολοκληρο', 'αυγα ολοκληρα', 'αυγο', 'αυγα', 'αυγο βραστο', 'αυγα βραστα', 'ομελετα', 'egg', 'eggs'] },
  { foodId: 'protein-powder', unitGrams: 30, unitWords: ['scoop', 'σκουπ', 'μεριδα'], aliases: ['πρωτεινη σκονη', 'σκονη πρωτεινη', 'πρωτεινη', 'isoclear', 'whey', 'protein', 'σκουπ'] },
  { foodId: 'feta', unitGrams: 30, unitWords: ['φετα', 'κομματι'], aliases: ['φετα τυρι', 'τυρι φετα', 'φετα', 'feta'] },
  { foodId: 'bread', unitGrams: 30, unitWords: ['φετα', 'φετεσ'], aliases: ['ψωμι ολικησ', 'μαυρο ψωμι', 'ψωμι τοστ', 'ψωμι', 'τοστ', 'bread'] },
  { foodId: 'banana', unitGrams: 100, unitWords: ['μπανανα', 'μπανανεσ'], aliases: ['μπανανα', 'μπανανεσ', 'banana'] },
  { foodId: 'mango', unitGrams: 180, unitWords: ['μανγκο'], aliases: ['μανγκο', 'mango'] },
  { foodId: 'avocado', unitGrams: 140, unitWords: ['αβοκαντο'], aliases: ['αβοκαντο', 'avocado'] },
  { foodId: 'chicken', unitGrams: 150, aliases: ['στηθοσ κοτοπουλο', 'κοτοπουλο φιλετο', 'κοτοπουλο', 'chicken'] },
  { foodId: 'salmon', unitGrams: 150, aliases: ['σολομοσ', 'σολομο', 'σολωμοσ', 'σολωμο', 'salmon'] },
  { foodId: 'sea-bream', unitGrams: 150, aliases: ['τσιπουρα', 'τσιπουρεσ', 'sea bream'] },
  { foodId: 'rice', unitGrams: 180, aliases: ['ρυζι μπασματι', 'ρυζι βραστο', 'ρυζι μαγειρεμενο', 'ρυζι', 'rice'] },
  { foodId: 'potato', unitGrams: 150, unitWords: ['πατατα', 'πατατεσ'], aliases: ['πατατα βραστη', 'πατατεσ βραστεσ', 'πατατεσ φουρνου', 'πατατεσ', 'πατατα', 'potato'] },
  { foodId: 'peas', unitGrams: 200, aliases: ['αρακασ', 'αρακα', 'peas'] },
  { foodId: 'green-beans', unitGrams: 200, aliases: ['φασολακια', 'φασολακι', 'λαχανικα', 'μπροκολο', 'σαλατα', 'κολοκυθακια'] },
  { foodId: 'olive-oil', unitGrams: 10, unitWords: ['κσ', 'κουταλια', 'κουταλιεσ', 'κ.σ'], aliases: ['ελαιολαδο', 'λαδι', 'olive oil'] },
  { foodId: 'yogurt', unitGrams: 200, unitWords: ['κεσεδακι', 'μπολ'], aliases: ['γιαουρτι στραγγιστο', 'γιαουρτι', 'yogurt'] },
  { foodId: 'skyr', unitGrams: 200, unitWords: ['κεσεδακι', 'μπολ'], aliases: ['skyr', 'σκυρ'] },
  { foodId: 'honey', unitGrams: 10, unitWords: ['κγ', 'κσ', 'κουταλακι', 'κουταλια'], aliases: ['μελι', 'honey'] },
  { foodId: 'almond', unitGrams: 1.2, aliases: ['αμυγδαλα', 'αμυγδαλο', 'almond', 'almonds'] },
  { foodId: 'berries', unitGrams: 100, aliases: ['μουρα', 'βατομουρα', 'φραουλεσ', 'μυρτιλα', 'berries'] },
  { foodId: 'rice-flour', unitGrams: 50, aliases: ['ριζαλευρο', 'ρυζαλευρο', 'rice flour'] },
];

const SLOT_PREFIX_RE = /^(πρωινο|πρωι|πριν(?:\s+το)?\s*(?:gym|γυμναστηριο)|μεσημεριανο|μεσημερι|μετα(?:\s+το)?\s*(?:gym|γυμναστηριο)|βραδινο|βραδυ|σνακ|επιδορπιο|ενδιαμεσο|snack)\s*:\s*(.+)$/i;

function detectSlotPrefix(line: string): { slot?: Exclude<MealSlotKind, 'custom'>; rest: string } {
  const norm = normalizeGreekText(line);
  const m = SLOT_PREFIX_RE.exec(norm);
  if (!m) return { rest: line.trim() };

  const label = m[1];
  const colonIdx = line.indexOf(':');
  const rest = colonIdx >= 0 ? line.slice(colonIdx + 1).trim() : line.trim();

  if (/βραδ/.test(label)) return { slot: 'dinner', rest };
  if (/πρωι|πριν/.test(label)) return { slot: 'pre', rest };
  if (/μεσημερ|μετα/.test(label)) return { slot: 'lunch', rest };
  if (/σνακ|επιδορπ|ενδιαμεσ|snack/.test(label)) return { slot: 'snack', rest };
  return { rest };
}

function buildFoodMatchers(foods: FoodItem[]) {
  const rulesMap = new Map<string, FoodRule>();
  for (const r of DEFAULT_FOOD_RULES) {
    rulesMap.set(r.foodId, r);
  }

  return foods.map((food) => {
    const rule = rulesMap.get(food.id);
    const nameTokens = normalizeGreekText(food.name)
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    const aliasList = Array.from(
      new Set([
        normalizeGreekText(food.name),
        ...(rule?.aliases.map(normalizeGreekText) ?? []),
        ...nameTokens,
      ]),
    )
      .filter((a) => a.length >= 3)
      .sort((a, b) => b.length - a.length);

    return {
      food,
      aliases: aliasList,
      unitGrams: rule?.unitGrams,
    };
  });
}

function splitIntoFoodSegments(text: string): string[] {
  const normalized = text
    .replace(/\s+\+\s+/g, ', ')
    .replace(/\+/g, ', ')
    .replace(/\s+(?:και|κι|με)\s+/gi, ', ');
  return normalized
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseNumberStr(raw: string): number {
  const val = parseFloat(raw.replace(',', '.'));
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function parseQuantityFromSegment(
  normSegment: string,
  foodId: string,
  unitGrams?: number,
): number {
  // Explicit grams: "150g", "150gr", "150 γρ", "150 γραμμαρια"
  const gramsMatch = /(\d+(?:[.,]\d+)?)\s*(?:g|gr|γρ|γραμ|γραμμαρια)\b/i.exec(normSegment);
  if (gramsMatch) {
    const val = parseNumberStr(gramsMatch[1]);
    if (val > 0) return Math.round(val);
  }

  // Explicit spoon / scoop units
  const spoonMatch = /(\d+(?:[.,]\d+)?)\s*(?:κ\.?\s*σ\.?|κουταλι(?:α|εσ)?|scoop|σκουπ)\b/i.exec(normSegment);
  if (spoonMatch) {
    const count = parseNumberStr(spoonMatch[1]);
    if (count > 0) {
      const perUnit = foodId === 'protein-powder' ? 30 : foodId === 'honey' || foodId === 'olive-oil' ? 10 : unitGrams ?? 15;
      return Math.round(count * perUnit);
    }
  }

  // Generic number in the segment (e.g. "150 σολομοσ", "σολομοσ 150", "2 αυγα", "1 μπανανα", "15 αμυγδαλα")
  const numMatch = /(?:^|\s)(\d+(?:[.,]\d+)?)(?=\s|$)/.exec(normSegment);
  if (numMatch) {
    const n = parseNumberStr(numMatch[1]);
    if (n > 0) {
      // If small count and food has a natural piece weight (eggs, whites, banana, bread slices, almonds, etc.)
      if (foodId === 'almond' && n <= 40) {
        return Math.max(5, Math.round(n * 1.2));
      }
      if (unitGrams && n <= 12 && ['egg', 'egg-white', 'banana', 'mango', 'avocado', 'bread', 'feta', 'protein-powder', 'honey', 'olive-oil', 'yogurt', 'skyr'].includes(foodId)) {
        return Math.round(n * unitGrams);
      }
      if (n >= 10) {
        return Math.round(n);
      }
      if (unitGrams) {
        return Math.round(n * unitGrams);
      }
    }
  }

  // Fractions like "μισο" / "1/2"
  if (/\bμισ[οη]\b/.test(normSegment)) {
    return Math.round((unitGrams ?? getDefaultFoodGrams(foodId)) * 0.5);
  }

  return getDefaultFoodGrams(foodId);
}

/**
 * Splits a single segment further when the user omits commas, e.g. "σολομος 150 πατατες 200 αρακας"
 * or "2 αυγα φετα 40 μπανανα".
 */
function findMatchesInSegment(
  segment: string,
  matchers: ReturnType<typeof buildFoodMatchers>,
  slot?: Exclude<MealSlotKind, 'custom'>,
): { matches: ParsedFoodMatch[]; leftover: string } {
  const norm = normalizeGreekText(segment);
  if (!norm) return { matches: [], leftover: '' };

  type SpanMatch = {
    start: number;
    end: number;
    food: FoodItem;
    unitGrams?: number;
    alias: string;
  };

  const spans: SpanMatch[] = [];

  for (const matcher of matchers) {
    for (const alias of matcher.aliases) {
      let searchFrom = 0;
      while (searchFrom < norm.length) {
        const idx = norm.indexOf(alias, searchFrom);
        if (idx === -1) break;
        const beforeOk = idx === 0 || norm[idx - 1] === ' ';
        const afterIdx = idx + alias.length;
        const afterOk = afterIdx === norm.length || norm[afterIdx] === ' ';

        if (beforeOk && afterOk) {
          const overlaps = spans.some(
            (s) => !(afterIdx <= s.start || idx >= s.end),
          );
          if (!overlaps) {
            spans.push({
              start: idx,
              end: afterIdx,
              food: matcher.food,
              unitGrams: matcher.unitGrams,
              alias,
            });
          }
        }
        searchFrom = afterIdx + 1;
      }
    }
  }

  if (spans.length === 0) {
    return { matches: [], leftover: segment.trim() };
  }

  spans.sort((a, b) => a.start - b.start);

  const matches: ParsedFoodMatch[] = [];
  for (let i = 0; i < spans.length; i++) {
    const curr = spans[i];
    const prevEnd = i === 0 ? 0 : spans[i - 1].end;
    const nextStart = i === spans.length - 1 ? norm.length : spans[i + 1].start;

    // Look for a quantity attached immediately before (if not claimed by previous match) or after this match
    const afterSlice = norm.slice(curr.end, nextStart).trim();
    const beforeSlice = norm.slice(prevEnd, curr.start).trim();

    let grams: number;
    const afterHasQty = /^(?:\d+(?:[.,]\d+)?\s*(?:g|gr|γρ|γραμ|γραμμαρια|κ\.?\s*σ\.?|κουταλι(?:α|εσ)?|scoop|σκουπ)?(?:\s|$))/.test(afterSlice);
    if (afterHasQty) {
      grams = parseQuantityFromSegment(`${curr.alias} ${afterSlice}`, curr.food.id, curr.unitGrams);
    } else if (/(?:^|\s)(?:\d+(?:[.,]\d+)?(?:\s*(?:g|gr|γρ|κ\.?\s*σ\.?|κουταλι(?:α|εσ)?|scoop|σκουπ))?|μισ[οη])$/.test(beforeSlice)) {
      grams = parseQuantityFromSegment(`${beforeSlice} ${curr.alias}`, curr.food.id, curr.unitGrams);
    } else {
      grams = getDefaultFoodGrams(curr.food.id);
    }

    matches.push({
      foodId: curr.food.id,
      foodName: curr.food.name,
      grams: Math.max(5, Math.round(grams)),
      sourceSegment: segment.trim(),
      slot,
    });
  }

  return { matches, leftover: '' };
}

export function parseFreeMealTextOffline(
  rawText: string,
  foods: FoodItem[],
): MealTextParseResult {
  const matchedMap = new Map<string, ParsedFoodMatch>();
  const unmatched: string[] = [];

  const lines = rawText
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { matched: [], unmatched: [] };
  }

  const matchers = buildFoodMatchers(foods);

  for (const line of lines) {
    const { slot, rest } = detectSlotPrefix(line);
    if (!rest) continue;

    const segments = splitIntoFoodSegments(rest);
    for (const segment of segments) {
      const { matches, leftover } = findMatchesInSegment(segment, matchers, slot);
      if (matches.length === 0) {
        if (leftover) unmatched.push(leftover);
        continue;
      }
      for (const m of matches) {
        const key = `${m.slot ?? 'none'}:${m.foodId}`;
        const existing = matchedMap.get(key);
        if (existing) {
          existing.grams += m.grams;
        } else {
          matchedMap.set(key, { ...m });
        }
      }
    }
  }

  return {
    matched: Array.from(matchedMap.values()),
    unmatched,
  };
}
