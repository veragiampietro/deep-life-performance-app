// Paddle checkout (overlay). Only public values here: a client-side token and a price id.
// Set VITE_PADDLE_CLIENT_TOKEN and VITE_PADDLE_PRICE_ID in .env.production once Paddle is set up.
const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string | undefined
const price = import.meta.env.VITE_PADDLE_PRICE_ID as string | undefined
export const paddleReady = Boolean(token && price)

type PaddleGlobal = { Environment: { set: (e: string) => void }; Initialize: (o: object) => void; Checkout: { open: (o: object) => void } }
declare global { interface Window { Paddle?: PaddleGlobal } }

let loading: Promise<PaddleGlobal> | null = null
function load(onDone: () => void) {
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
    s.onload = () => {
      const P = window.Paddle!
      if (token!.startsWith('test_')) P.Environment.set('sandbox')
      P.Initialize({ token, eventCallback: (e: { name: string }) => { if (e.name === 'checkout.completed') onDone() } })
      resolve(P)
    }
    s.onerror = reject
    document.head.appendChild(s)
  })
  return loading
}

export async function buy(email: string, onDone: () => void) {
  const P = await load(onDone)
  P.Checkout.open({ items: [{ priceId: price, quantity: 1 }], customer: { email }, customData: { email: email.toLowerCase(), programme: 'self-guided' } })
}
