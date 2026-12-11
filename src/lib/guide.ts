import type { Guide } from './prefs'

export const CHARACTERS: Record<Guide['character'], { name: string; icon: string; pitch: number; rate: number }> = {
  vera: { name: 'Vera', icon: 'V', pitch: 1.05, rate: 0.95 },
  luna: { name: 'Luna the whale', icon: '🐋', pitch: 0.8, rate: 0.85 },
  sasso: { name: 'Sasso the ibex', icon: '🐐', pitch: 1, rate: 1.05 },
  otto: { name: 'Otto the octopus', icon: '🐙', pitch: 1.2, rate: 1 },
  bit: { name: 'Coach Bit', icon: '🤖', pitch: 1.3, rate: 1.1 },
}
export const TONES: Guide['tone'][] = ['calm', 'energetic', 'playful', 'wise']
export const MOODS = ['Calm', 'Tired', 'Tense', 'Restless', 'Strong'] as const
export type Mood = (typeof MOODS)[number]

const OPEN: Record<Guide['tone'], Record<Mood, string>> = {
  calm: { Calm: 'Good. Let’s keep this quiet feeling with you.', Tired: 'Tired is fine. We’ll go gently today.', Tense: 'I hear the tension. A long exhale is the first step.', Restless: 'Restless energy can settle. Let’s give it a rhythm.', Strong: 'You feel strong. Let’s use it with care.' },
  energetic: { Calm: 'Calm and ready. Let’s go!', Tired: 'Low battery? Three minutes of breathing will recharge you.', Tense: 'Tension is energy. Let’s put it to work.', Restless: 'Let’s turn that buzz into focus.', Strong: 'Love it. Today we push a little further.' },
  playful: { Calm: 'Smooth as still water. Nice.', Tired: 'Even whales rest between dives. Small steps today.', Tense: 'Shoulders up near your ears? Let them drop. Ahh.', Restless: 'Wiggly mind? Let’s give it a game: count your breaths.', Strong: 'Look at you! Ready to climb a mountain.' },
  wise: { Calm: 'Calm is not the absence of pressure. It is a skill you are building.', Tired: 'Listening to tiredness is also strength.', Tense: 'Notice the tension without judging it. Then breathe.', Restless: 'The mind moves; the breath can stay still.', Strong: 'Strength grows when you know when to rest.' },
}
const CLOSE: Record<Guide['tone'], string> = { calm: 'Take your time.', energetic: 'You’ve got this!', playful: 'See you on the other side.', wise: 'One breath at a time.' }

export function guideMessage(g: Guide, mood: Mood, next: string) {
  return `${OPEN[g.tone][mood]} Next for you: ${next} ${CLOSE[g.tone]}`
}

export function speak(g: Guide, text: string) {
  if (!('speechSynthesis' in window)) return false
  const u = new SpeechSynthesisUtterance(text)
  const c = CHARACTERS[g.character]
  u.lang = 'en-GB'; u.pitch = c.pitch; u.rate = c.rate * (g.tone === 'calm' || g.tone === 'wise' ? 0.92 : 1.05)
  speechSynthesis.cancel(); speechSynthesis.speak(u)
  return true
}
