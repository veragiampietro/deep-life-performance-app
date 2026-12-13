// One short lesson for each stage of the dive. Freediving on the surface, life and leadership underneath.
// Index 7 is touchdown (100 m), index 14 is resurfacing. Other programme lengths are spread over the same list.
export type Wisdom = {
  lesson: string
  /** A true story of someone who lives this value, or a proverb. */
  example: { kind: 'story' | 'proverb'; who: string; text: string }
  /** Optional: a photo (https URL you have the right to use), or a public video embed link (for example Cloudflare Stream or Vimeo). */
  image?: string
  video?: string
}

export const WISDOM: Wisdom[] = [
  { lesson: 'You cannot control the water. You can control your next breath. Start there.',
    example: { kind: 'story', who: 'Captain Chesley “Sully” Sullenberger, 2009', text: 'Both engines failed minutes after take-off from New York. He stayed calm, chose the Hudson River, and landed there. All 155 people on board survived.' } },
  { lesson: 'Slow is smooth, and smooth is fast. Rushing burns the oxygen you will need later.',
    example: { kind: 'proverb', who: 'A saying of special forces teams', text: '“Slow is smooth, smooth is fast.”' } },
  { lesson: 'Discomfort is not danger. Learn to tell them apart, and you will go further than fear allows.',
    example: { kind: 'proverb', who: 'Seneca, Letters to Lucilius', text: '“We suffer more often in imagination than in reality.”' } },
  { lesson: 'Nobody dives alone. Asking for a buddy is not weakness; it is the rule that keeps everyone alive.',
    example: { kind: 'story', who: 'Ernest Shackleton, 1914 to 1916', text: 'His ship Endurance was crushed by Antarctic ice. For almost two years he kept his crew together, and every one of the 28 men came home.' } },
  { lesson: 'Relax into the pressure instead of fighting it. Tension uses more air than depth does.',
    example: { kind: 'proverb', who: 'Japanese proverb', text: '“The bamboo that bends is stronger than the oak that resists.”' } },
  { lesson: 'Check in with yourself. Noticing early that something is off is a skill, not a failure.',
    example: { kind: 'story', who: 'Toyota’s andon cord', text: 'On a Toyota production line, any worker can pull a cord and stop the line when they see a problem. Small problems are fixed early, before they become big ones.' } },
  { lesson: 'Deep down, the surface feels far away. Trust your training more than your thoughts.',
    example: { kind: 'proverb', who: 'Attributed to the Greek poet Archilochus', text: '“We don’t rise to the level of our expectations; we fall to the level of our training.”' } },
  { lesson: 'Touchdown. You reached the goal, and the dive is not over. The deepest point is only halfway: now you have to come back.',
    example: { kind: 'story', who: 'John F. Kennedy, 1961', text: 'The goal he set was not only to land a man on the Moon, but to land him there “and return him safely to the Earth.” Reaching the goal was half of it.' } },
  { lesson: 'Most accidents happen on the way up. Stay present just when you think you have made it.',
    example: { kind: 'story', who: 'Ed Viesturs, mountaineer', text: 'He climbed all fourteen 8,000-metre peaks without bottled oxygen. His rule: “Getting to the top is optional. Getting down is mandatory.”' } },
  { lesson: 'Turning early is wisdom, not defeat. The best divers know when to stop.',
    example: { kind: 'story', who: 'Göran Kropp, Everest 1996', text: 'He turned back less than 100 metres below the summit because his turnaround time had passed. He came home safely, went back up, and reached the top later that month.' } },
  { lesson: 'Breathe out fully. Let go of what you do not need to carry to the surface.',
    example: { kind: 'story', who: 'Steve Jobs, Apple 1997', text: 'Back at a struggling Apple, he cut the product line down to just four products. Deciding what not to do gave the company room to breathe, and to grow.' } },
  { lesson: 'Your limit moves when you respect it. Push it gently, never by force.',
    example: { kind: 'story', who: 'Eliud Kipchoge, Vienna 2019', text: 'After years of patient training, he became the first person to run a marathon in under two hours. His motto: “No human is limited.”' } },
  { lesson: 'Choose your own depth. Other people’s records are not your dive.',
    example: { kind: 'proverb', who: 'A runner’s saying', text: '“Run your own race.”' } },
  { lesson: 'Near the surface, slow down. Small, calm movements bring you home.',
    example: { kind: 'proverb', who: 'Swahili proverb', text: '“Haraka haraka haina baraka”: hurry, hurry has no blessing.' } },
  { lesson: 'Surfaced, and OK. A goal reached at any cost is not a success. Reach it, and come back whole: that is the real performance.',
    example: { kind: 'story', who: 'The freediving surface protocol', text: 'In competition, a deep dive only counts if, right after surfacing, the diver takes off the mask, makes the OK sign and says “I’m OK.” Depth without coming back well is not a result.' } },
]

/** Depth in metres and lesson for step i of n: down to 100 m at the halfway step, then back up to the surface. */
export function diveStage(i: number, n: number) {
  const h = Math.ceil(n / 2)
  if (i < h) {
    const depth = Math.round((100 * (i + 1)) / h)
    const w = i === h - 1 ? 7 : Math.round((i * 6) / Math.max(1, h - 2))
    return { depth, up: false, wisdom: WISDOM[w], touchdown: i === h - 1 }
  }
  const k = i - h + 1, up = n - h
  const depth = Math.round(100 * (1 - k / up))
  const w = i === n - 1 ? 14 : 8 + Math.round(((k - 1) * 5) / Math.max(1, up - 2))
  return { depth, up: true, wisdom: WISDOM[w], touchdown: false }
}
