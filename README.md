# DeepLife Performance

The participant app for **The Limit Is You**, Vera Giampietro's 12-week leadership programme.
An installable web app (PWA) with three views: participant, facilitator and company sponsor.

## How it is built

- **App:** React + TypeScript (Vite), Tailwind CSS, installable as a PWA. Deep Life Extreme palette in `src/index.css`.
- **Data:** Supabase in **Central Europe (Zurich)**: Postgres database, email sign-in and file storage.
  The app talks to Supabase directly; there is no other server that sees personal data.
- **Hosting:** Cloudflare Pages serves only the app's files.
- **Privacy:** enforced by row-level security in `supabase/migrations/0001_init.sql`.
  Participants see their own data; reflections are private unless shared; company sponsors only get
  group figures through `company_summary()`, hidden when fewer than 5 people contributed.

## Run it locally

```bash
npm install
cp .env.example .env   # then fill in the two Supabase values
npm run dev
```

## One-time setup (Vera)

### 1. Supabase project in Zurich
1. In the Supabase dashboard, click **New project**. Name: `deep-life-performance`. Region: **Central Europe (Zurich)**. Save the database password somewhere safe.
2. Open [`supabase/setup_all.sql`](supabase/setup_all.sql), click the **Copy raw file** button, then in Supabase open **SQL Editor > New query**, paste and click **Run**. (It combines the two migrations and the seed.)
3. **Authentication > Sign In / Providers**: keep Email enabled and turn **on** "Allow new users to sign up". The app stays invite-only through the hook in step 3.
4. **Authentication > URL Configuration**: set Site URL to the app's address (after step 2 below), e.g. `https://deep-life-performance-app.pages.dev`.
5. **Project Settings > API**: copy the **Project URL** and the **anon public** key. These two values are safe to share; they are not secrets.

### 2. Cloudflare Pages
1. **Workers & Pages > Create > Pages > Connect to Git**, pick `deep-life-performance-app`.
2. Framework preset: **Vite** (build command `npm run build`, output folder `dist`).
3. Under **Environment variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from step 1.5.
4. Deploy. Every push to `main` redeploys automatically.

### 3. Make Vera the admin, then lock sign-up to invitations
1. Sign in on the app with your own email (this creates your account).
2. In the SQL Editor run:

```sql
update public.profiles set is_admin = true where email = 'YOUR EMAIL';
```

3. No sign-up hook: sign-up is open because the self-guided programme is sold to anyone. Corporate cohorts stay private because membership only comes from an invitation.
4. Optional: **Authentication > Emails > Magic Link**: add `Your code: {{ .Token }}` to the message so people can type a 6-digit code instead of tapping the link (useful when the app is installed on a phone).

Existing project upgrading from Phase 0: run the migrations from `0003` to `0007` in `supabase/migrations/`, in order, then do steps 1.3 and 3.

### 4. Self-guided programme (when ready to sell)
- **Paddle**: create a product and a one-off price. Put the client-side token and price id in `.env.production` as `VITE_PADDLE_CLIENT_TOKEN` and `VITE_PADDLE_PRICE_ID` (both public). Deploy `supabase/functions/paddle-webhook` and set its secret `PADDLE_WEBHOOK_SECRET` in Supabase; point a Paddle notification for `transaction.completed` to the function URL.
- **Videos**: upload to Cloudflare Stream with "require signed URLs" on, then put each video id in `template_steps.video_uid` for its week. Deploy `supabase/functions/video-url` with secrets `CF_ACCOUNT_ID`, `CF_STREAM_TOKEN`, `CF_STREAM_CUSTOMER`.
- Week 1 is free; weeks 2 to 12 unlock after payment. To give someone free access, an admin inserts a row in `enrollments` with `source = 'gift'`.

## Roadmap

- **Phase 0 (done):** skeleton, brand, sign-in, database and privacy rules.
- **Phase 1 (MVP, built):** invites, dive line, daily breathing, missions (propose, vote, track), reflections, start assessment, facilitator overview and posts.
- **Phase 2:** mid, final and follow-up assessments, observations, peer feedback, company view, report, reminders.
- **Phase 3:** multiple cohorts and companies, 6-week and executive versions, certificate, data export and deletion.

### 5. Phone notifications
1. In the app, as admin: **Admin > Phone notification keys > Create keys**. Put the public key in `.env.production` as `VITE_VAPID_PUBLIC_KEY` (public) and both keys in Supabase secrets as `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`.
2. Deploy `send-reminders` and `notify-cohort` from `supabase/functions/`. Add a secret `CRON_SECRET` (long random text).
3. **Integrations > Cron**: every 15 minutes, call the `send-reminders` Edge Function with header `x-cron-secret: <CRON_SECRET>`.
4. On iPhone, notifications work only once the app is added to the Home Screen (iOS 16.4 or later).
