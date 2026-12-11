import { useState } from 'react'
import { usePrefs } from '../lib/usePrefs'
import { DEFAULT_GUIDE } from '../lib/prefs'
import { CHARACTERS, MOODS, guideMessage, speak, type Mood } from '../lib/guide'
import { Button, Card } from './ui'

export default function GuideCard({ next }: { next: string }) {
  const { prefs } = usePrefs()
  const g = prefs.guide ?? DEFAULT_GUIDE
  const c = CHARACTERS[g.character]
  const [mood, setMood] = useState<Mood | null>(null)
  const msg = mood ? guideMessage(g, mood, next) : ''
  return (
    <Card>
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid h-12 w-12 shrink-0 place-content-center rounded-full bg-mist text-2xl text-navy">{c.icon}</span>
        <div className="flex-1">
          <p className="text-sm text-muted">{c.name}</p>
          {!mood ? (<>
            <p className="font-serif text-2xl">How do you feel right now?</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {MOODS.map((m) => <button key={m} onClick={() => setMood(m)} className="min-h-11 rounded-full border border-line px-4 text-sm">{m}</button>)}
            </div>
          </>) : (<>
            <p className="mt-1" aria-live="polite">{msg}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="quiet" onClick={() => speak(g, msg)}>Listen</Button>
              <button onClick={() => setMood(null)} className="min-h-11 text-sm text-muted underline">Change</button>
            </div>
          </>)}
        </div>
      </div>
    </Card>
  )
}
