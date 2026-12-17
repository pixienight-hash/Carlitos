import type { Phase } from '@/types';
import { toLocalDateString } from '@/services/dates';

export const phases: Phase[] = [
  {
    id: 1,
    name: 'PHASE 1',
    nameEl: 'ΦΑΣΗ 1',
    location: 'Home',
    locationEl: 'Σπίτι',
    weeks: 'Weeks 1–2',
    dateRange: 'Now → 16/09',
    startDate: '2026-09-01',
    endDate: '2026-09-16',
    nutrition: {
      restKcal: 1400,
      restProtein: 142,
      strengthKcal: 1500,
      strengthProtein: 145,
      rideKcal: 1750,
      rideProtein: 143,
      notesEl: [
        'Στο ποδήλατο: μπανάνα / Haribo κάθε 45\'',
        'Μετά ποδήλατο: Isoclear + μπανάνα μέσα σε 30\'',
        'Μόνο πραγματικό φαγητό στο ποδήλατο',
      ],
    },
  },
  {
    id: 2,
    name: 'PHASE 2',
    nameEl: 'ΦΑΣΗ 2',
    location: 'Family Home',
    locationEl: 'Οικογενειακό Σπίτι',
    weeks: 'Weeks 3–4',
    dateRange: '16/09 → 30/09',
    startDate: '2026-09-16',
    endDate: '2026-09-30',
    nutrition: {
      restKcal: 1500,
      restProtein: 120,
      strengthKcal: 1500,
      strengthProtein: 120,
      rideKcal: 1500,
      rideProtein: 120,
      notesEl: [
        'Δύο Isoclear shakes/μέρα = 50g πρωτεΐνη εξασφαλισμένη',
        'Μισές μερίδες υδατανθράκων',
        'Διπλή σαλάτα',
      ],
    },
  },
  {
    id: 3,
    name: 'PHASE 3',
    nameEl: 'ΦΑΣΗ 3',
    location: 'Return',
    locationEl: 'Επιστροφή',
    weeks: 'Weeks 5–6',
    dateRange: '30/09 → 14/10',
    startDate: '2026-09-30',
    endDate: '2026-10-14',
    nutrition: {
      restKcal: 1400,
      restProtein: 142,
      strengthKcal: 1500,
      strengthProtein: 145,
      rideKcal: 1750,
      rideProtein: 143,
    },
  },
  {
    id: 4,
    name: 'PHASE 4',
    nameEl: 'ΦΑΣΗ 4',
    location: 'Quarter Goal',
    locationEl: 'Τριμηνιαίος Στόχος',
    weeks: 'October → December',
    dateRange: 'October → December',
    startDate: '2026-10-14',
    endDate: '2026-12-31',
    nutrition: {
      restKcal: 1400,
      restProtein: 145,
      strengthKcal: 1750,
      strengthProtein: 145,
      rideKcal: 1750,
      rideProtein: 143,
      notesEl: [
        'Στόχος τριμήνου: 69 → 63 kg · τελικός 59 kg',
        'Πρωτεΐνη: 140–145g/μέρα',
        'Στόχος: -5 kg σε 12 εβδομάδες',
      ],
    },
  },
];

export function getActivePhase(date: Date | string = new Date()): Phase {
  const dateStr = typeof date === 'string' ? date : toLocalDateString(date);
  for (const phase of phases) {
    if (dateStr >= phase.startDate && dateStr < phase.endDate) {
      return phase;
    }
  }
  return phases[phases.length - 1];
}

export function getPhaseById(id: number): Phase | undefined {
  return phases.find((p) => p.id === id);
}
