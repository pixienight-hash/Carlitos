import type { MoodLevel, NutritionMedal } from '@/types';
import { getDateParts, getDayOfWeekIndex, toLocalDateString } from '@/services/dates';

export const moodOptions: { level: MoodLevel; emoji: string; labelEl: string }[] = [
  { level: 'exhausted', emoji: '😴', labelEl: 'Εξαντλημένη' },
  { level: 'stressed', emoji: '😤', labelEl: 'Στρεσαρισμένη' },
  { level: 'neutral', emoji: '😐', labelEl: 'Ουδέτερη' },
  { level: 'good', emoji: '🙂', labelEl: 'Καλά' },
  { level: 'happy', emoji: '😊', labelEl: 'Χαρούμενη' },
  { level: 'fire', emoji: '🔥', labelEl: 'Φωτιά' },
];

export const moodLabels: Record<MoodLevel, string> = {
  exhausted: 'Εξαντλημένη',
  stressed: 'Στρεσαρισμένη',
  neutral: 'Ουδέτερη',
  good: 'Καλά',
  happy: 'Χαρούμενη',
  fire: 'Φωτιά',
};

export const moodEmojis: Record<MoodLevel, string> = {
  exhausted: '😴',
  stressed: '😤',
  neutral: '😐',
  good: '🙂',
  happy: '😊',
  fire: '🔥',
};

export const moodScores: Record<MoodLevel, number> = {
  exhausted: 1,
  stressed: 2,
  neutral: 3,
  good: 4,
  happy: 5,
  fire: 5,
};

export const nutritionMedals: { medal: NutritionMedal; emoji: string; labelEl: string }[] = [
  { medal: 'gold', emoji: '🥇', labelEl: 'Τέλεια' },
  { medal: 'silver', emoji: '🥈', labelEl: 'Καλά' },
  { medal: 'bronze', emoji: '🥉', labelEl: 'Αποδεκτή' },
  { medal: 'none', emoji: '👎', labelEl: 'Κακή' },
];

export const nutritionMedalEmojis: Record<NutritionMedal, string> = {
  gold: '🥇',
  silver: '🥈',
  bronze: '🥉',
  none: '👎',
};

export const kneeStatusOptions = [
  { status: 'good' as const, emoji: '🟢', labelEl: 'Καλά', shortEl: 'Καλά' },
  { status: 'discomfort' as const, emoji: '🟡', labelEl: 'Ενόχληση', shortEl: 'Λίγο' },
  { status: 'pain' as const, emoji: '🔴', labelEl: 'Πόνος', shortEl: 'Πόνος' },
];

export const headacheStatusOptions = [
  { status: 'none' as const, emoji: '🟢', labelEl: 'Κανένας', shortEl: 'Όχι' },
  { status: 'mild' as const, emoji: '🟡', labelEl: 'Ήπιος', shortEl: 'Ήπιος' },
  { status: 'strong' as const, emoji: '🔴', labelEl: 'Έντονος', shortEl: 'Πολύ' },
];

export const waterQuickAdd = [
  { label: '+250ml', value: 0.25 },
  { label: '+500ml', value: 0.5 },
  { label: '-250ml', value: -0.25 },
];

export const waterTargets = [1.0, 1.5, 2.0, 2.5, 3.0];

export const greekDayNames = [
  'Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο',
];

export const greekMonthNames = [
  'Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου',
  'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου',
];

export function formatGreekDateString(dateStr: string): { dayName: string; dateStr: string } {
  const { month, day } = getDateParts(dateStr);
  const dayName = greekDayNames[getDayOfWeekIndex(dateStr)];
  const formatted = `${day} ${greekMonthNames[month - 1]}`;
  return { dayName, dateStr: formatted };
}

export function formatGreekDate(date: Date): { dayName: string; dateStr: string } {
  return formatGreekDateString(toLocalDateString(date));
}
