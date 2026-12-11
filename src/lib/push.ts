import { db } from './db'

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
export const pushSupported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const pushConfigured = Boolean(KEY)
export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
export const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

const b64 = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)) }

export async function currentSubscription() {
  if (!pushSupported) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

/** Ask permission, subscribe this device and store it. Returns an error message or ''. */
export async function enablePush(userId: string) {
  if (!pushSupported) return isIOS && !isStandalone ? 'On iPhone, first add the app to your Home Screen (Share > Add to Home Screen), then open it from there.' : 'This browser does not support notifications.'
  if (!KEY) return 'Notifications are not switched on yet.'
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'Notifications are blocked. You can allow them in your phone settings.'
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(KEY) })
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
  const { error } = await db().from('push_subscriptions').upsert({ endpoint: j.endpoint, user_id: userId, p256dh: j.keys.p256dh, auth: j.keys.auth })
  return error ? 'Could not save. Check your connection.' : ''
}
export async function disablePush() {
  const sub = await currentSubscription()
  if (sub) { await db().from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe() }
}

/** Creates a VAPID key pair in this browser. The private key never leaves the device until Vera pastes it into Supabase. */
export async function makeVapidKeys() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))
  const enc = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const jwk = await crypto.subtle.exportKey('jwk', k.privateKey)
  return { publicKey: enc(raw), privateKey: jwk.d! }
}
