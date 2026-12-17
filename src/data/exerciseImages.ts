// Per-exercise demonstrative photos (public/images/exercises/<slug>.jpg).
// Each image was visually verified to show that exact exercise.
// Provenance: public web image search, downloaded copies; licenses not
// individually verified — see parent report for source pages.
const BY_ILLUSTRATION: Record<string, string> = {
  'assisted-pull-up': 'assisted-pull-up',
  'back-extension': 'back-extension',
  'cable-crunch': 'cable-crunch',
  'cable-kickback': 'cable-kickback',
  'single-leg-calf-raise': 'calf-raise',
  'dead-bug': 'dead-bug',
  deadlift: 'deadlift',
  'face-pull': 'face-pull',
  'wall-handstand': 'wall-handstand',
  handstand: 'handstand',
  'hanging-knee-raise': 'hanging-knee-raise',
  'hip-abduction': 'hip-abduction',
  'hip-thrust': 'hip-thrust',
  'isometric-leg-press': 'isometric-leg-press',
  'l-sit': 'l-sit',
  'lat-pulldown': 'lat-pulldown',
  'lateral-raise': 'lateral-raise',
  'leg-curl': 'leg-curl',
  'leg-press': 'leg-press',
  'overhead-press': 'overhead-press',
  'pallof-press': 'pallof-press',
  'pull-ups': 'pull-ups',
  'rear-delt': 'rear-delt-raise',
  'romanian-deadlift': 'romanian-deadlift',
  'seated-row': 'seated-row',
  'terminal-knee-extension': 'terminal-knee-extension',
};

const BY_NAME: Record<string, string> = {
  'Assisted Pull-up': 'assisted-pull-up',
  'Back Extension 45°': 'back-extension',
  'Cable Crunch': 'cable-crunch',
  'Cable Kickback': 'cable-kickback',
  'Calf Raise': 'calf-raise',
  'Dead Bug': 'dead-bug',
  Deadlift: 'deadlift',
  'Face Pull': 'face-pull',
  Handstand: 'handstand',
  'Wall Handstand Hold': 'wall-handstand',
  'Hanging Knee Raise': 'hanging-knee-raise',
  'Hip Abduction': 'hip-abduction',
  'Hip Abduction (machine)': 'hip-abduction',
  'Hip Thrust': 'hip-thrust',
  'Hip Thrust with 2s pause': 'hip-thrust',
  'Isometric Leg Press (~60° bend)': 'isometric-leg-press',
  'L-sit': 'l-sit',
  'Lat Pulldown': 'lat-pulldown',
  'Lateral Raise': 'lateral-raise',
  'Leg Curl': 'leg-curl',
  'Leg Press (high feet, short range)': 'leg-press',
  'Overhead Press (dumbbells)': 'overhead-press',
  'Pallof Press': 'pallof-press',
  'Pull-ups': 'pull-ups',
  'Rear Delt Raise': 'rear-delt-raise',
  'Romanian Deadlift': 'romanian-deadlift',
  'Seated Row': 'seated-row',
  'Terminal Knee Extension': 'terminal-knee-extension',
};

export function exercisePhoto(name: string, illustrationType?: string): string | null {
  const slug =
    (illustrationType && BY_ILLUSTRATION[illustrationType]) || BY_NAME[name] || null;
  return slug ? `/images/exercises/${slug}.jpg` : null;
}
