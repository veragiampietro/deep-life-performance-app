// Demo mode: the whole app runs on sample data kept in this browser tab, with no account and no server.
// Turned on with ?demo in the link or the "Try the demo" button; "Exit demo" turns it off.
// A tiny in-memory stand-in for the Supabase REST, RPC, auth and functions endpoints the app uses.

const FLAG = 'dlp-demo'
export const DEMO_STORAGE_KEY = 'dlp-demo-auth'

export function isDemo() {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search)
  if (q.has('demo')) { localStorage.setItem(FLAG, '1'); history.replaceState(null, '', window.location.pathname) }
  return localStorage.getItem(FLAG) === '1'
}
export function startDemo() { localStorage.setItem(FLAG, '1'); window.location.reload() }
export function exitDemo() {
  localStorage.removeItem(FLAG); localStorage.removeItem(DEMO_STORAGE_KEY); localStorage.removeItem('dl-prefs')
  window.location.href = window.location.pathname
}

const ME = 'demo-0000-0000-0000-000000000001'
const CORP = 'demo-cohort-corporate'
const SELF = 'demo-cohort-self'

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const today = new Date(); today.setHours(0, 0, 0, 0)
const monday = addDays(today, -((today.getDay() + 6) % 7))
const corpStart = addDays(monday, -35) // week 6: mid-point, mission 3 running, mission 4 being voted
const selfStart = addDays(monday, -14) // week 3
const ago = (days: number, h = 9) => { const d = addDays(today, -days); d.setHours(h); return d.toISOString() }

export function demoSession() {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365
  return { access_token: 'demo', token_type: 'bearer', expires_in: 31536000, expires_at: exp, refresh_token: 'demo',
    user: { id: ME, aud: 'authenticated', role: 'authenticated', email: 'demo@deeplifeperformance.com', app_metadata: {}, user_metadata: {}, created_at: ago(40) } }
}

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const PEOPLE: [string, string, string][] = [
  [ME, 'Anna Keller', 'Anna K'], ['p2', 'Marc Tanner', 'Marc T'], ['p3', 'Sofia Rossi', 'Sofia R'], ['p4', 'Luca Meier', 'Luca M'],
  ['p5', 'Eva Schmid', 'Eva S'], ['p6', 'Noah Weber', 'Noah W'], ['p7', 'Lea Brunner', 'Lea B'], ['p8', 'David Frei', 'David F'],
  ['p9', 'Mia Huber', 'Mia H'], ['p10', 'Jonas Graf', 'Jonas G'],
]
const AV = [
  { skin: '#E8C4A8', hair: 'long', hairColor: '#4A3426', extra: 'none', bg: '#C9D8E2' },
  { skin: '#9C6B48', hair: 'bun', hairColor: '#1E1A17', extra: 'mask', bg: '#D8E5D3' },
  { skin: '#F1D3BC', hair: 'short', hairColor: '#B7793F', extra: 'none', bg: '#EEE8DF' },
]
const PTS = [0, 720, 655, 625, 540, 480, 430, 390, 310, 240]
const B7 = [0, 6, 5, 5, 4, 4, 3, 3, 2, 1]

const CORP_STEPS: [number, number, string, string, string][] = [
  [1, 1, 'in_person', 'Beyond Control', 'Breath, calm, accepting discomfort'],
  [2, 2, 'check_in', 'Remote check-in', '45 minutes online'],
  [3, 3, 'mission', 'Mission 1', 'Set by Vera'],
  [4, 4, 'in_person', 'Stronger Together', 'Trust and breath holds in pairs'],
  [5, 5, 'mission', 'Mission 2', 'Voted by the group'],
  [6, 5, 'check_in', 'Remote check-in', '45 minutes online'],
  [7, 6, 'mission', 'Mission 3', 'Mid-point assessment'],
  [8, 7, 'in_person', 'The Mind Game', 'Freediving in a pool, small groups'],
  [9, 8, 'mission', 'Mission 4', 'Voted by the group'],
  [10, 8, 'check_in', 'Remote check-in', '45 minutes online'],
  [11, 9, 'mission', 'Mission 5', 'Voted by the group'],
  [12, 10, 'in_person', 'Beyond the Comfort Zone', 'Climbing'],
  [13, 11, 'mission', 'Mission 6', 'Your personal mission'],
  [14, 11, 'check_in', 'Remote check-in', '45 minutes online'],
  [15, 12, 'in_person', 'Leadership in Uncertainty', 'Off-site finale and graduation'],
]
const SELF_TITLES = ['Arrive', 'The long exhale', 'Body before mind', 'Steady under noise', 'Hold the line', 'Halfway', 'Uncertainty',
  'Speak under pressure', 'Trust', 'Judgement', 'Lead the room', 'Beyond limits']

function seed(): Record<string, Row[]> {
  const t: Record<string, Row[]> = {}
  t.profiles = PEOPLE.map(([id, full_name, display_name], i) => ({ id, full_name, display_name, email: null, is_admin: false, hide_from_ranking: false, prefs: id === ME ? null : { avatar: AV[i % 3] } }))
  t.cohorts = [
    { id: CORP, name: 'Leadership Team Demo', start_date: ymd(corpStart), company_id: 'co1', kind: 'corporate' },
    { id: SELF, name: 'Deeper: group of ' + ymd(selfStart), start_date: ymd(selfStart), company_id: null, kind: 'self_guided' },
  ]
  t.memberships = [
    { user_id: ME, cohort_id: CORP, role: 'participant', cohorts: { name: 'Leadership Team Demo' } },
    { user_id: ME, cohort_id: SELF, role: 'participant', cohorts: { name: 'Self-guided' } },
    { user_id: ME, cohort_id: CORP, role: 'facilitator', cohorts: { name: 'Leadership Team Demo' } },
    { user_id: ME, cohort_id: CORP, role: 'sponsor', cohorts: { name: 'Leadership Team Demo' } },
  ]
  t.cohort_steps = [
    ...CORP_STEPS.map(([position, week, kind, title, detail]) => ({ id: 'cs' + position, cohort_id: CORP,
      due_date: ymd(addDays(corpStart, (week - 1) * 7 + (kind === 'check_in' ? 3 : kind === 'in_person' ? 1 : 0))), template_steps: { position, week, kind, title, detail } })),
    ...SELF_TITLES.map((title, i) => ({ id: 'ss' + (i + 1), cohort_id: SELF, due_date: ymd(addDays(selfStart, i * 7)),
      template_steps: { position: i + 1, week: i + 1, kind: 'mission', title, detail: 'Video, mission, daily breathing and Sunday check-in' } })),
  ]
  t.step_progress = ['cs1', 'cs2', 'cs3', 'cs4', 'cs5', 'cs6', 'ss1', 'ss2'].map((s) => ({ user_id: ME, cohort_step_id: s }))
  for (const [id] of PEOPLE.slice(1, 8)) for (const s of ['cs1', 'cs4']) t.step_progress.push({ user_id: id, cohort_step_id: s })
  t.breathing_sessions = [1, 2, 3, 5, 6, 8, 9, 10].map((d, i) => ({ id: 'b' + i, user_id: ME, exercise: 'daily', minutes: 5, done_on: ymd(addDays(today, -d)) }))
  t.missions = [
    { id: 'm1', cohort_id: CORP, round: 1, status: 'chosen', proposed_by: null, created_at: ago(30), text: 'Before every meeting this week, take three long exhales before you speak.' },
    { id: 'm2', cohort_id: CORP, round: 2, status: 'chosen', proposed_by: 'p2', created_at: ago(20), text: 'Say "I don\'t know yet" once a day instead of guessing.' },
    { id: 'm3', cohort_id: CORP, round: 3, status: 'chosen', proposed_by: 'p3', created_at: ago(14), text: 'Take one cold shower every morning and breathe slowly through it.' },
    { id: 'm4a', cohort_id: CORP, round: 4, status: 'proposed', proposed_by: 'p4', created_at: ago(3), text: 'Give one piece of honest feedback you have been holding back.' },
    { id: 'm4b', cohort_id: CORP, round: 4, status: 'proposed', proposed_by: 'p5', created_at: ago(2), text: 'Spend 20 minutes a day with no phone, no screen, just walking.' },
    { id: 'm4c', cohort_id: CORP, round: 4, status: 'proposed', proposed_by: 'p6', created_at: ago(1), text: 'Lead one meeting without slides.' },
    ...SELF_TITLES.map((_, i) => ({ id: 'sm' + (i + 1), cohort_id: SELF, round: i + 1, status: 'chosen', proposed_by: null, created_at: ago(20),
      text: ['Breathe five minutes every morning before you look at your phone.', 'Use the long exhale before every call.', 'Take the stairs and breathe out slowly on each floor.'][i % 3] })),
  ]
  t.votes = [['p2', 'm4a'], ['p3', 'm4a'], ['p4', 'm4b'], ['p5', 'm4a'], ['p6', 'm4c']].map(([user_id, mission_id]) => ({ user_id, mission_id, cohort_id: CORP, round: 4 }))
  t.mission_days = [1, 2, 3].map((d) => ({ user_id: ME, mission_id: 'm3', day: ymd(addDays(today, -d)) }))
  t.posts = [
    { id: 'u1', cohort_id: CORP, kind: 'update', author_id: 'vera', created_at: ago(1, 18), profiles: { full_name: 'Vera Giampietro' },
      body: 'Well done on the cold showers this week! Remember: the exhale is your friend. Vote for Mission 4 before Monday, and see you in the pool on week 7.' },
    { id: 'f1', cohort_id: CORP, kind: 'feed', author_id: 'p2', created_at: ago(0, 8), profiles: { full_name: 'Marc Tanner' }, body: 'Day 4 of cold showers. Still swearing, but breathing slower 😅' },
    { id: 'f2', cohort_id: CORP, kind: 'feed', author_id: 'p3', created_at: ago(1, 12), profiles: { full_name: 'Sofia Rossi' }, body: 'Used box breathing before my board presentation. It really worked.' },
    { id: 'f3', cohort_id: CORP, kind: 'feed', author_id: 'p7', created_at: ago(2, 20), profiles: { full_name: 'Lea Brunner' }, body: 'Who else is nervous about the pool session? 🌊' },
  ]
  t.reactions = [['u1', 'p2', 'heart'], ['u1', 'p3', 'strong'], ['u1', 'p5', 'heart'], ['f1', 'p4', 'fire'], ['f1', 'p3', 'strong'], ['f2', 'p2', 'clap'], ['f3', 'p6', 'calm']]
    .map(([post_id, user_id, emoji]) => ({ post_id, user_id, emoji }))
  t.reflections = []
  t.assessments = [{ user_id: ME, cohort_id: CORP, kind: 'start', scores: { 'Self-regulation': 2, 'Risk awareness': 3, Adaptability: 3, Communication: 4, Trust: 3, Judgement: 3 } }]
  t.satisfaction = []
  t.notification_settings = []
  t.push_subscriptions = []
  t.point_adjustments = [{ id: 'pa1', cohort_id: CORP, user_id: 'p2', points: 25, reason: 'Helped a teammate in the pool', created_at: ago(5) }]
  t.invitations = PEOPLE.slice(1).map(([, full_name], i) => ({ id: 'i' + i, cohort_id: CORP, role: 'participant', full_name, email: full_name.toLowerCase().replace(' ', '.') + '@example.com', accepted_at: ago(40), created_at: ago(41) }))
  t.companies = [{ id: 'co1', name: 'Demo Company' }]
  t.templates = []
  return t
}

let T = seed()
let n = 0
const realCohort = (c: string) => c.replace(/-[fc]$/, '')

// The facilitator and company views use cohort ids with a suffix, so they can sit next to the participant view.
function cohortFilter(v: string) { return realCohort(v) }

function matches(row: Row, params: URLSearchParams) {
  for (const [k, raw] of params) {
    if (['select', 'order', 'limit', 'on_conflict', 'columns', 'offset'].includes(k)) continue
    const [op, ...rest] = raw.split('.'); const v = rest.join('.')
    const cell = row[k] === null || row[k] === undefined ? 'null' : String(row[k])
    const val = k === 'cohort_id' ? cohortFilter(v) : v
    if (op === 'eq' && cell !== val) return false
    if (op === 'neq' && cell === val) return false
    if (op === 'in') { const list = val.replace(/^\(|\)$/g, '').split(',').map((s) => s.replace(/^"|"$/g, '')); if (!list.includes(cell)) return false }
    if (op === 'is' && cell !== val) return false
  }
  return true
}

function pointsOf(uid: string, cohort: string) {
  if (uid !== ME) return PTS[PEOPLE.findIndex((p) => p[0] === uid)] ?? 0
  const steps = T.step_progress.filter((r) => r.user_id === ME && T.cohort_steps.find((s) => s.id === r.cohort_step_id)?.cohort_id === cohort).length
  const br = Math.min(T.breathing_sessions.filter((b) => b.user_id === ME).length, 99)
  const md = T.mission_days.filter((d) => d.user_id === ME).length
  const rf = T.reflections.filter((r) => r.user_id === ME).length
  return 30 * br + 50 * steps + 20 * md + 30 * rf
}
const myDays7 = () => new Set(T.breathing_sessions.filter((b) => b.done_on >= ymd(addDays(today, -6))).map((b) => b.done_on)).size
const myDays = () => new Set(T.breathing_sessions.map((b) => b.done_on)).size
const prefsOf = (uid: string) => T.profiles.find((p) => p.id === uid)?.prefs

function rpc(name: string, args: Row): unknown {
  const c = realCohort(String(args.c ?? ''))
  switch (name) {
    case 'has_paid': return true
    case 'join_self_guided': return null
    case 'mission_vote_totals': return T.missions.filter((m) => m.cohort_id === c && m.round === args.r && m.status !== 'archived')
      .map((m) => ({ mission_id: m.id, votes: T.votes.filter((v) => v.mission_id === m.id).length }))
    case 'cohort_ranking': {
      const me = T.profiles.find((p) => p.id === ME)!
      return PEOPLE.map(([id, , nick], i) => ({ user_id: id, name: id === ME ? (me.display_name || nick) : nick, avatar: prefsOf(id)?.avatar ?? null,
        breathing_days: id === ME ? myDays() : B7[i] * 4, breathing_days_7: id === ME ? myDays7() : B7[i], points: pointsOf(id, c) }))
        .filter((r) => !(r.user_id === ME && me.hide_from_ranking))
    }
    case 'world_ranking': {
      const names = ['Blue Dolphin', 'Sara L', 'Quiet Storm', 'Tom B', 'Nadia K', 'Deep Calm', 'Paolo V', 'Ines R']
      const rows = names.map((name, i) => ({ place: 0, user_id: 'w' + i, name, avatar: AV[i % 3], points: 980 - i * 85 }))
      rows.push({ place: 0, user_id: ME, name: T.profiles[0].display_name || 'Anna K', avatar: prefsOf(ME)?.avatar ?? null, points: pointsOf(ME, SELF) })
      return rows.sort((a, b) => b.points - a.points).map((r, i) => ({ ...r, place: i + 1 }))
    }
    case 'cohort_overview': return PEOPLE.map(([id, full_name], i) => ({ user_id: id, full_name, email: null,
      steps_done: id === ME ? T.step_progress.filter((r) => r.user_id === ME && String(r.cohort_step_id).startsWith('cs')).length : [6, 6, 5, 6, 4, 6, 3, 5, 2, 6][i],
      overdue: [0, 0, 1, 0, 1, 0, 2, 0, 3, 0][i], breathing_days_7: id === ME ? myDays7() : B7[i], last_active: ymd(addDays(today, -[0, 0, 1, 0, 2, 0, 5, 1, 9, 0][i])) }))
    case 'company_activity': return [{ participants: 10, avg_steps: 5.4, pct_on_track: 80, avg_breathing_days_7: 4.1, steps_due: 6 }]
    case 'company_summary': {
      const s = { start: [2.6, 3.0, 3.1, 3.4, 3.2, 3.0], mid: [3.5, 3.4, 3.6, 3.7, 3.9, 3.5] }
      const sk = ['Self-regulation', 'Risk awareness', 'Adaptability', 'Communication', 'Trust', 'Judgement']
      return (['start', 'mid'] as const).flatMap((k) => sk.map((skill, i) => ({ participants: 10, avg_steps_completed: 5.4, assessment_kind: k, respondents: k === 'start' ? 10 : 7, skill, avg_score: s[k][i] })))
    }
    case 'satisfaction_summary': return [{ respondents: 0, avg_overall: null, nps: null }]
    case 'company_activity_none': return []
    default: return []
  }
}

function json(body: unknown, status = 200) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init)
  const url = new URL(req.url)
  const path = url.pathname
  const method = req.method.toUpperCase()
  const text = method === 'GET' || method === 'HEAD' ? '' : await req.text()
  const body = text ? JSON.parse(text) : null
  await new Promise((r) => setTimeout(r, 120)) // feel like a network

  if (path.startsWith('/auth/v1/')) {
    if (path.endsWith('/logout')) { exitDemo(); return new Response(null, { status: 204 }) }
    if (path.endsWith('/user')) return json(demoSession().user)
    return json(demoSession())
  }
  if (path.startsWith('/functions/v1/')) {
    if (path.endsWith('/notify-cohort')) return json({ sent: 9 })
    return json({}) // no video yet: the app shows "Vera's video is on its way"
  }
  if (path.startsWith('/rest/v1/rpc/')) return json(rpc(path.split('/').pop()!, body ?? {}))

  const table = path.split('/').pop()!
  const rows = (T[table] ??= [])
  const params = url.searchParams
  const single = (req.headers.get('Accept') ?? '').includes('vnd.pgrst.object')
  const wantRows = (req.headers.get('Prefer') ?? '').includes('return=representation')
  const out = (list: Row[]) => single ? json(list[0] ?? null, list[0] || method === 'GET' ? 200 : 406) : json(wantRows || method === 'GET' ? list : undefined, wantRows || method === 'GET' ? 200 : 201)

  if (method === 'GET') {
    let list = rows.filter((r) => matches(r, params))
    const order = params.get('order')
    if (order) { const [col, dir] = order.split('.'); list = [...list].sort((a, b) => (String(a[col] ?? '') < String(b[col] ?? '') ? -1 : 1) * (dir === 'desc' ? -1 : 1)) }
    const limit = params.get('limit'); if (limit) list = list.slice(0, Number(limit))
    if (single && list.length === 0) return json(null)
    return out(list)
  }
  if (method === 'POST') {
    const items: Row[] = Array.isArray(body) ? body : [body]
    const keys = params.get('on_conflict')?.split(',')
    const prefer = req.headers.get('Prefer') ?? ''
    const saved: Row[] = []
    for (const it of items) {
      const x: Row = { ...it }
      if (x.cohort_id) x.cohort_id = realCohort(x.cohort_id)
      const k = keys ?? (table === 'profiles' ? ['id'] : table === 'push_subscriptions' ? ['endpoint'] : table === 'notification_settings' ? ['user_id'] : null)
      const hit = prefer.includes('resolution') && k ? rows.find((r) => k.every((c) => String(r[c]) === String(x[c]))) : undefined
      if (hit) { if (!prefer.includes('ignore-duplicates')) Object.assign(hit, x); saved.push(hit); continue }
      x.id ??= 'n' + ++n
      x.created_at ??= new Date().toISOString()
      if (table === 'posts') x.profiles = { full_name: T.profiles.find((p) => p.id === x.author_id)?.full_name ?? 'Vera Giampietro' }
      if (table === 'missions') x.status ??= 'proposed'
      rows.push(x); saved.push(x)
    }
    return out(saved)
  }
  if (method === 'PATCH') {
    const list = rows.filter((r) => matches(r, params)); list.forEach((r) => Object.assign(r, body)); return out(list)
  }
  if (method === 'DELETE') {
    const gone = rows.filter((r) => matches(r, params)); T[table] = rows.filter((r) => !gone.includes(r)); return out(gone)
  }
  return json({ message: 'Not available in the demo' }, 400)
}

export function resetDemo() { T = seed() }
