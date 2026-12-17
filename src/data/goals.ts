import type { Goal } from '@/types';

export const goals: Goal[] = [
  {
    id: 'weight',
    name: 'Weight',
    nameEl: 'Βάρος',
    current: '69 kg',
    target: '63 kg (τρίμηνο) · 59 kg τελικός',
    progress: 0,
    category: 'weight',
  },
  {
    id: 'body-composition',
    name: 'Body Composition',
    nameEl: 'Σύσταση Σώματος',
    category: 'fitness',
  },
  {
    id: 'cycling-consistency',
    name: 'Cycling Consistency',
    nameEl: 'Συνέπεια Ποδηλάτου',
    category: 'habit',
  },
  {
    id: 'l-sit',
    name: 'L-sit',
    nameEl: 'L-sit',
    category: 'skill',
  },
  {
    id: 'handstand',
    name: 'Handstand',
    nameEl: 'Handstand',
    category: 'skill',
  },
  {
    id: 'pull-ups',
    name: 'Pull-ups',
    nameEl: 'Αρσεις',
    category: 'skill',
  },
  {
    id: 'german-learning',
    name: 'German Learning',
    nameEl: 'Μάθηση Γερμανικών',
    category: 'language',
  },
  {
    id: 'weekly-training',
    name: 'Weekly Training Consistency',
    nameEl: 'Εβδομαδιαία Συνέπεια Προπόνησης',
    category: 'habit',
  },
];
