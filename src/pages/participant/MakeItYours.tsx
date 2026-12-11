import { useState } from 'react'
import { db } from '../../lib/db'
import { usePrefs } from '../../lib/usePrefs'
import { DEFAULT_AVATAR, DEFAULT_GUIDE, THEMES, type Avatar, type Prefs, type ThemeId } from '../../lib/prefs'
import { CHARACTERS, TONES } from '../../lib/guide'
import AvatarFace from '../../components/AvatarFace'
import { Button, Card, Input, Muted } from '../../components/ui'

const SKINS = ['#F3D9C4', '#E8C4A0', '#C99A72', '#9C6B48', '#6B4630', '#4A3022']
const HAIR = ['#1E1A17', '#3B2A20', '#7A4E2D', '#C89B5B', '#B8B2AA', '#9A3B2E']
const BGS = ['#C9D8E2', '#EEE8DF', '#D8E5D3', '#F2DCD5', '#4F82A6', '#1F3345']

function Swatches({ list, value, onPick, label }: { list: string[]; value: string; onPick: (c: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {list.map((c) => <button key={c} onClick={() => onPick(c)} aria-pressed={value === c} aria-label={`${label} ${c}`}
        className={`h-11 w-11 rounded-full border-2 ${value === c ? 'border-navy' : 'border-transparent'}`} style={{ background: c }} />)}
    </div>
  )
}
function Pills<T extends string>({ list, value, onPick, label }: { list: [T, string][]; value: T; onPick: (v: T) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {list.map(([k, l]) => <button key={k} onClick={() => onPick(k)} aria-pressed={value === k} className={`min-h-11 rounded-full px-4 text-sm ${value === k ? 'bg-navy text-ivory' : 'border border-line'}`}>{l}</button>)}
    </div>
  )
}

export default function MakeItYours({ userId, displayName, onName }: { userId: string; displayName: string; onName: (n: string) => void }) {
  const { prefs, save } = usePrefs()
  const [nick, setNick] = useState(displayName)
  const a = { ...DEFAULT_AVATAR, ...(prefs.avatar ?? {}) }
  const g = prefs.guide ?? DEFAULT_GUIDE
  const set = (p: Partial<Prefs>) => save({ ...prefs, ...p })
  const setA = (p: Partial<Avatar>) => set({ avatar: { ...a, ...p } })
  async function saveNick() { await db().from('profiles').update({ display_name: nick.trim() || null }).eq('id', userId); onName(nick.trim()) }

  return (
    <Card title="Make it yours">
      <div className="flex items-center gap-4">
        <AvatarFace a={a} size={88} label="Your avatar" />
        <div className="flex-1">
          <label className="text-sm text-muted" htmlFor="nick">Name in rankings</label>
          <div className="mt-1 flex gap-2"><Input id="nick" value={nick} onChange={(e) => setNick(e.target.value)} maxLength={30} placeholder="e.g. Blue Dolphin" /><Button variant="quiet" onClick={saveNick} disabled={nick.trim() === displayName}>Save</Button></div>
        </div>
      </div>

      <h3 className="mt-6 text-xl">Avatar</h3>
      <div className="mt-2 flex flex-col gap-3">
        <Swatches list={SKINS} value={a.skin} onPick={(skin) => setA({ skin })} label="Skin" />
        <Pills list={[['short', 'Short hair'], ['long', 'Long hair'], ['bun', 'Bun'], ['none', 'No hair']]} value={a.hair} onPick={(hair) => setA({ hair })} label="Hair" />
        <Swatches list={HAIR} value={a.hairColor} onPick={(hairColor) => setA({ hairColor })} label="Hair colour" />
        <Pills list={[['none', 'Nothing'], ['mask', 'Freediving mask'], ['glasses', 'Glasses']]} value={a.extra} onPick={(extra) => setA({ extra })} label="Extra" />
        <Swatches list={BGS} value={a.bg} onPick={(bg) => setA({ bg })} label="Background" />
      </div>

      <h3 className="mt-6 text-xl">Colours and style</h3>
      <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Colour theme">
        {(Object.keys(THEMES) as ThemeId[]).map((k) => (
          <button key={k} onClick={() => set({ theme: k })} aria-pressed={(prefs.theme ?? 'ocean') === k}
            className={`flex min-h-14 items-center gap-2 rounded-xl border-2 p-2 text-left text-sm ${(prefs.theme ?? 'ocean') === k ? 'border-navy' : 'border-line'}`}>
            <span aria-hidden className="h-8 w-8 shrink-0 rounded-full" style={{ background: `linear-gradient(135deg, ${THEMES[k].page} 50%, ${THEMES[k].accent} 50%)` }} />{THEMES[k].name}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <Pills list={[['classic', 'Classic'], ['soft', 'Soft and round'], ['sharp', 'Clean and sharp']]} value={prefs.style ?? 'classic'} onPick={(style) => set({ style })} label="Style" />
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={Boolean(prefs.dark)} onChange={(e) => set({ dark: e.target.checked })} className="h-5 w-5 accent-[var(--color-navy)]" />Dark mode</label>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={Boolean(prefs.large)} onChange={(e) => set({ large: e.target.checked })} className="h-5 w-5 accent-[var(--color-navy)]" />Larger text</label>
      </div>

      <h3 className="mt-6 text-xl">Your guide</h3>
      <Muted>Your guide greets you on Home, asks how you feel and tells you what’s next. Tap Listen to hear it.</Muted>
      <div className="mt-2 flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Guide">
          {(Object.keys(CHARACTERS) as (keyof typeof CHARACTERS)[]).map((k) => (
            <button key={k} onClick={() => set({ guide: { ...g, character: k } })} aria-pressed={g.character === k}
              className={`flex min-h-14 items-center gap-2 rounded-xl border-2 p-2 text-left text-sm ${g.character === k ? 'border-navy' : 'border-line'}`}>
              <span aria-hidden className="grid h-9 w-9 shrink-0 place-content-center rounded-full bg-mist text-lg text-navy">{CHARACTERS[k].icon}</span>{CHARACTERS[k].name}
            </button>
          ))}
        </div>
        <Pills list={TONES.map((t) => [t, t[0].toUpperCase() + t.slice(1)] as [typeof t, string])} value={g.tone} onPick={(tone) => set({ guide: { ...g, tone } })} label="Tone" />
      </div>
    </Card>
  )
}
