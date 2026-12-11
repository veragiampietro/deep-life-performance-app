// Personal look: theme, style, text size, avatar and guide. Stored in profiles.prefs (and cached on the device).
export type Avatar = { skin: string; hair: 'short' | 'long' | 'bun' | 'none'; hairColor: string; extra: 'none' | 'mask' | 'glasses'; bg: string }
export type Guide = { character: 'vera' | 'luna' | 'sasso' | 'otto' | 'bit'; tone: 'calm' | 'energetic' | 'playful' | 'wise' }
export type Prefs = { theme?: ThemeId; dark?: boolean; style?: 'classic' | 'soft' | 'sharp'; large?: boolean; avatar?: Avatar; guide?: Guide }

export type ThemeId = 'ocean' | 'sand' | 'mist' | 'sage' | 'coral' | 'night'
export const THEMES: Record<ThemeId, { name: string; accent: string; navy: string; page: string; card: string }> = {
  ocean: { name: 'Ocean', accent: '#4F82A6', navy: '#1F3345', page: '#FAF8F5', card: '#EEE8DF' },
  sand: { name: 'Sand', accent: '#A07A4F', navy: '#4A3726', page: '#FBF8F3', card: '#F0E6D8' },
  mist: { name: 'Mist', accent: '#5D8AA8', navy: '#2C4254', page: '#F6F9FB', card: '#E3ECF2' },
  sage: { name: 'Sage', accent: '#5F8A6B', navy: '#26402F', page: '#F7F8F4', card: '#E5EBE0' },
  coral: { name: 'Coral', accent: '#B5604F', navy: '#4A2622', page: '#FBF7F5', card: '#F2E4DF' },
  night: { name: 'Deep night', accent: '#7FA9C9', navy: '#C9D8E2', page: '#121C26', card: '#1E2B38' },
}
export const DEFAULT_AVATAR: Avatar = { skin: '#E8C4A0', hair: 'short', hairColor: '#3B2A20', extra: 'none', bg: '#C9D8E2' }
export const DEFAULT_GUIDE: Guide = { character: 'vera', tone: 'calm' }

export function applyPrefs(p: Prefs) {
  const r = document.documentElement.style
  const t = THEMES[p.theme ?? 'ocean']
  const dark = p.dark || p.theme === 'night'
  r.setProperty('--color-accent', t.accent)
  r.setProperty('--color-navy', dark ? t.accent : t.navy)
  r.setProperty('--color-page', dark ? '#121C26' : t.page)
  r.setProperty('--color-card', dark ? '#1E2B38' : t.card)
  r.setProperty('--color-ink', dark ? '#EEF2F5' : '#1E2B38')
  r.setProperty('--color-muted', dark ? '#A9B6C1' : '#55636F')
  r.setProperty('--color-ivory', dark ? '#121C26' : '#FAF8F5')
  r.setProperty('--color-line', dark ? '#33424F' : '#D9D1C5')
  const rad = p.style === 'soft' ? ['1rem', '1.5rem', '2rem'] : p.style === 'sharp' ? ['0.25rem', '0.375rem', '0.5rem'] : ['0.5rem', '0.75rem', '1rem']
  r.setProperty('--radius-lg', rad[0]); r.setProperty('--radius-xl', rad[1]); r.setProperty('--radius-2xl', rad[2])
  r.fontSize = p.large ? '112.5%' : ''
  document.documentElement.toggleAttribute('data-dark', Boolean(dark))
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121C26' : t.page)
  try { localStorage.setItem('dl-prefs', JSON.stringify(p)) } catch { /* private mode */ }
}
export function cachedPrefs(): Prefs { try { return JSON.parse(localStorage.getItem('dl-prefs') ?? '{}') } catch { return {} } }
