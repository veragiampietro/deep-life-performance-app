import { useEffect, useState } from 'react'
import { db, type Post } from '../../lib/db'
import { Button, Card, Empty, TextArea } from '../../components/ui'
import { EMOJI, useReactions } from '../../components/Reactions'
import { pushConfigured } from '../../lib/push'

export default function Updates({ cohortId, userId }: { cohortId: string; userId: string }) {
  const [list, setList] = useState<Post[]>([])
  const [text, setText] = useState('')
  const [push, setPush] = useState(true)
  const [msg, setMsg] = useState('')
  const { list: reacts } = useReactions(list.map((p) => p.id))
  async function load() {
    const { data } = await db().from('posts').select('id, kind, body, created_at, author_id, profiles(full_name)').eq('cohort_id', cohortId).eq('kind', 'update').order('created_at', { ascending: false })
    setList((data ?? []) as unknown as Post[])
  }
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps
  async function post() {
    if (!text.trim()) return
    await db().from('posts').insert({ cohort_id: cohortId, author_id: userId, kind: 'update', body: text.trim() })
    if (push && pushConfigured) {
      const { data } = await db().functions.invoke('notify-cohort', { body: { cohort_id: cohortId, title: 'Message from Vera', body: text.trim() } })
      setMsg(data?.sent !== undefined ? `Sent to ${data.sent} phone${data.sent === 1 ? '' : 's'}.` : 'Posted. The phone notification could not be sent.')
    }
    setText(''); load()
  }
  async function remove(id: string) { await db().from('posts').delete().eq('id', id); load() }
  return (
    <div className="flex flex-col gap-5">
      <Card title="Post an update">
        <TextArea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="What should the group know this week?" aria-label="Update" />
        {msg && <p role="status" className="mt-2 text-sm text-muted">{msg}</p>}
        <div className="mt-2 flex items-center justify-between"><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} className="h-5 w-5 accent-[var(--color-navy)]" />Also send as a phone notification</label><Button onClick={post} disabled={!text.trim()}>Post</Button></div>
      </Card>
      <Card title="Earlier updates">
        {list.length === 0 ? <Empty>No updates yet.</Empty> : (
          <ul className="flex flex-col divide-y divide-line">{list.map((p) => (
            <li key={p.id} className="py-3">
              <p className="text-sm text-muted">{new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
              <p className="whitespace-pre-line">{p.body}</p>
              <p className="mt-1 text-sm">{(Object.keys(EMOJI) as (keyof typeof EMOJI)[]).map((e) => { const n = reacts.filter((r) => r.post_id === p.id && r.emoji === e).length; return n ? <span key={e} className="mr-3">{EMOJI[e]} {n}</span> : null })}</p>
              <button onClick={() => remove(p.id)} className="min-h-11 text-sm text-muted underline">Delete</button>
            </li>
          ))}</ul>
        )}
      </Card>
    </div>
  )
}
