import { useEffect, useState } from 'react'
import { db, type Post } from '../../lib/db'
import { Button, Card, Empty, TextArea } from '../../components/ui'
import { ReactionBar, useReactions } from '../../components/Reactions'

export default function Feed({ userId, cohortId }: { userId: string; cohortId: string }) {
  const [posts, setPosts] = useState<Post[]>([])
  const [text, setText] = useState('')
  const { list, reload } = useReactions(posts.map((p) => p.id))
  async function load() {
    const { data } = await db().from('posts').select('id, kind, body, created_at, author_id, profiles(full_name)').eq('cohort_id', cohortId).eq('kind', 'feed').order('created_at', { ascending: false }).limit(50)
    setPosts((data ?? []) as unknown as Post[])
  }
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps
  async function post() {
    if (!text.trim()) return
    await db().from('posts').insert({ cohort_id: cohortId, author_id: userId, kind: 'feed', body: text.trim() })
    setText(''); load()
  }
  async function remove(id: string) { await db().from('posts').delete().eq('id', id); load() }
  return (
    <Card title="Group wall">
      <TextArea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Share something with your group" aria-label="New post" />
      <div className="mt-2 flex justify-end"><Button onClick={post} disabled={!text.trim()}>Post</Button></div>
      {posts.length === 0 ? <Empty>No posts yet. Be the first.</Empty> : (
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {posts.map((p) => (
            <li key={p.id} className="py-3">
              <p className="text-sm text-concrete">{p.profiles?.full_name?.split(' ')[0] ?? 'A participant'} · {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
              <p className="whitespace-pre-line">{p.body}</p>
              <ReactionBar postId={p.id} userId={userId} all={list} onChange={reload} />
              {p.author_id === userId && <button onClick={() => remove(p.id)} className="min-h-11 text-sm text-concrete underline">Delete</button>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
