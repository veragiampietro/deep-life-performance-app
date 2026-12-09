import { useEffect, useState } from 'react'
import { db } from '../lib/db'

export const EMOJI = { heart: '❤️', strong: '💪', fire: '🔥', calm: '😌', clap: '👏' } as const
type Key = keyof typeof EMOJI
type R = { post_id: string; user_id: string; emoji: Key }

/** Loads reactions for many posts at once. */
export function useReactions(postIds: string[]) {
  const [list, setList] = useState<R[]>([])
  const key = postIds.join(',')
  async function load() {
    if (!postIds.length) { setList([]); return }
    const { data } = await db().from('reactions').select('post_id, user_id, emoji').in('post_id', postIds)
    setList((data ?? []) as R[])
  }
  useEffect(() => { load() }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return { list, reload: load }
}

export function ReactionBar({ postId, userId, all, onChange }: { postId: string; userId: string; all: R[]; onChange: () => void }) {
  const mine = new Set(all.filter((r) => r.post_id === postId && r.user_id === userId).map((r) => r.emoji))
  async function toggle(e: Key) {
    if (mine.has(e)) await db().from('reactions').delete().match({ post_id: postId, user_id: userId, emoji: e })
    else await db().from('reactions').insert({ post_id: postId, user_id: userId, emoji: e })
    onChange()
  }
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {(Object.keys(EMOJI) as Key[]).map((e) => {
        const n = all.filter((r) => r.post_id === postId && r.emoji === e).length
        return (
          <button key={e} onClick={() => toggle(e)} aria-pressed={mine.has(e)} aria-label={`React ${e}${n ? `, ${n}` : ''}`}
            className={`flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm ${mine.has(e) ? 'border border-deep-pink bg-black' : 'border border-line'}`}>
            <span aria-hidden>{EMOJI[e]}</span>{n > 0 && <span className="tabular-nums text-concrete">{n}</span>}
          </button>
        )
      })}
    </div>
  )
}
