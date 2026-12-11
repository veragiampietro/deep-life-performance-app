// Breathing library. One technique unlocks each programme week (week 1 = first two).
// Each phase: [label, seconds, circle size 0..1]. Dry, seated practice only: holds stay short.
export type Phase = [string, number, number]
export type Technique = { id: string; name: string; week: number; minutes: number; phases: Phase[]; why: string; how: string }

export const TECHNIQUES: Technique[] = [
  { id: 'daily', name: 'Long exhale', week: 1, minutes: 5, phases: [['Breathe in', 4, 1], ['Breathe out', 8, 0.5]],
    why: 'The exhale slows your heart. Your daily base practice.', how: 'In through the nose for 4, out slowly for 8. Let the belly move, not the shoulders.' },
  { id: 'box', name: 'Box breathing', week: 1, minutes: 5, phases: [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0.5], ['Hold', 4, 0.5]],
    why: 'Steady and even. Brings focus when thoughts race.', how: 'Four equal sides: in, hold, out, hold. Keep the holds soft, with no strain.' },
  { id: 'diaphragm', name: 'Diaphragmatic breathing', week: 2, minutes: 5, phases: [['Belly rises', 5, 1], ['Belly falls', 5, 0.5]],
    why: 'Teaches the breathing muscle every freediver relies on.', how: 'One hand on the chest, one on the belly. Only the lower hand should move.' },
  { id: 'sigh', name: 'Physiological sigh', week: 3, minutes: 3, phases: [['Breathe in', 2, 0.85], ['Top up', 1, 1], ['Long sigh out', 6, 0.5]],
    why: 'The fastest way to calm down in the moment.', how: 'A full inhale through the nose, a short second sip on top, then a long, relaxed exhale through the mouth.' },
  { id: 'bee', name: 'Humming bee', week: 4, minutes: 5, phases: [['Breathe in', 4, 1], ['Hum out', 8, 0.5]],
    why: 'The vibration of the hum quiets a busy mind.', how: 'Inhale through the nose, then hum softly with the lips closed for the whole exhale.' },
  { id: 'nostril', name: 'Alternate nostril', week: 5, minutes: 5, phases: [['In, left', 4, 1], ['Out, right', 6, 0.5], ['In, right', 4, 1], ['Out, left', 6, 0.5]],
    why: 'Balancing and grounding before a demanding day.', how: 'Close one nostril gently with your thumb, then switch with your ring finger. Follow the cues.' },
  { id: '478', name: '4-7-8', week: 6, minutes: 3, phases: [['Breathe in', 4, 1], ['Hold', 7, 1], ['Breathe out', 8, 0.5]],
    why: 'A wind-down for the evening or before sleep.', how: 'In through the nose for 4, hold gently for 7, out through the mouth for 8. Skip the hold if it feels tense.' },
  { id: 'breatheup', name: 'Freediver’s breathe-up', week: 7, minutes: 5, phases: [['Relaxed in', 3, 0.9], ['Slow out', 7, 0.5], ['Pause', 2, 0.5]],
    why: 'How freedivers prepare: slow, relaxed and fully present.', how: 'Soft inhale, slow exhale through pursed lips, a natural pause. Seated, on land only.' },
]

export const unlocked = (week: number) => TECHNIQUES.filter((t) => t.week <= Math.max(1, week))
