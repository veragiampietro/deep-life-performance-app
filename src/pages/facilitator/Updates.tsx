import { useEffect, useState } from 'react'
import { db, type Post } from '../../lib/db'
import { Button, Card, Empty, Muted, TextArea } from '../../components/ui'
import { EMOJI, useReactions } from '../../components/Reactions'

export default function Updates({ cohortId, userId }: { cohortId: string; userId: string }) {
  const [list, setList] = useState<Post[]>([])
  const [text, setText] = useState('')
  const { list: reacts } = useReactions(list.map((p) => p.id))
  async function load() {
    const { data } = await db().from('posts').select('id, kind, body, created_at, author_id, profiles(full_name)').eq('cohort_id', cohortId).eq('kind', 'update').order('created_at', { ascending: false })
    setList((data ?? []) as unknown as Post[])
  }
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps
  async function post() {
    if (!text.trim()) return
    await db().from('posts').insert({ cohort_id: cohortId, author_id: userId, kind: 'update', body: text.trim() })
    setText(''); load()
  }
  async function remove(id: string) { await db().from('posts').delete().eq('id', id); load() }
  return (
    <div className="flex flex-col gap-5">
      <Card title="Post an update">
        <TextArea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="What should the group know this week?" aria-label="Update" />
        <div className="mt-2 flex items-center justify-between"><Muted>The latest update shows on every participant's Home.</Muted><Button onClick={post} disabled={!text.trim()}>Post</Button></div>
      </Card>
      <Card title="Earlier updates">
        {list.length === 0 ? <Empty>No updates yet.</Empty> : (
          <ul className="flex flex-col divide-y divide-line">{list.map((p) => (
            <li key={p.id} className="py-3">
              <p className="text-sm text-concrete">{new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
              <p className="whitespace-pre-line">{p.body}</p>
              <p className="mt-1 text-sm">{(Object.keys(EMOJI) as (keyof typeof EMOJI)[]).map((e) => { const n = reacts.filter((r) => r.post_id === p.id && r.emoji === e).length; return n ? <span key={e} className="mr-3">{EMOJI[e]} {n}</span> : null })}</p>
              <button onClick={() => remove(p.id)} className="min-h-11 text-sm text-concrete underline">Delete</button>
            </li>
          ))}</ul>
        )}
      </Card>
    </div>
  )
}
