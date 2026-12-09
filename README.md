# Deep Life Performance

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
3. **Authentication > Sign In / Providers > Email**: keep Email enabled. Turn **off** "Allow new users to sign up" (the app is invite-only).
4. **Authentication > URL Configuration**: set Site URL to the app's address (after step 2 below), e.g. `https://deep-life-performance-app.pages.dev`.
5. **Project Settings > API**: copy the **Project URL** and the **anon public** key. These two values are safe to share; they are not secrets.

### 2. Cloudflare Pages
1. **Workers & Pages > Create > Pages > Connect to Git**, pick `deep-life-performance-app`.
2. Framework preset: **Vite** (build command `npm run build`, output folder `dist`).
3. Under **Environment variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from step 1.5.
4. Deploy. Every push to `main` redeploys automatically.

### 3. Make Vera the admin
Invite yourself under **Authentication > Users > Invite user**, then in the SQL Editor run:

```sql
update public.profiles set is_admin = true where email = 'YOUR EMAIL';
```

## Roadmap

- **Phase 0 (this):** skeleton, brand, sign-in, database and privacy rules.
- **Phase 1 (MVP):** invites, dive line, daily breathing, missions (propose, vote, track), reflections, start assessment, facilitator overview and posts.
- **Phase 2:** mid, final and follow-up assessments, observations, peer feedback, company view, report, reminders.
- **Phase 3:** multiple cohorts and companies, 6-week and executive versions, certificate, data export and deletion.
