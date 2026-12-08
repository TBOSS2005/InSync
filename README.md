# InSync

A couples app: daily questions and little games to find out how in sync you are.
Built by TBOSS, Tishe and David.

It's a **PWA**: people open a link, tap **Install**, and it lives on their home screen
like a normal app (Android, iPhone and desktop), with offline caching and in-app update
prompts.

## What's in v0.1

- **Pairing**: one partner creates a 6-letter code or shares an invite link (`/join/CODE`);
  the other joins. Each partner plays on their own phone.
- **Daily question**: same question for everyone each day. Your partner's answer stays
  locked until you've answered too. Match = 100%.
- **How well do you know me?** 6 questions: answer about yourself, then guess your partner.
- **This or that**: 10 rapid-fire picks; score is how often you agree.
- **Sync score, streak and history**: the average of your last 30 rounds, plus a daily streak
  and per-game averages.
- **Install flow**: a one-tap install button where the browser supports it (Android, Chrome,
  Edge), step-by-step "Add to Home Screen" instructions on iPhone, a dismissible home-screen
  banner, and an "update available" toast when a new version is deployed.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
```

With no backend configured the app runs in **local demo mode**: data lives in the browser
and **each tab is a separate person**, so open two tabs to play both partners.

To test the installable build (service worker, manifest): `npm run build && npm run preview`.

## Connect the real backend (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor** → paste and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. **Authentication → Sign In / Providers → Anonymous sign-ins** → enable.
4. Copy `.env.example` to `.env` and fill in the project URL and anon key
   (**Project Settings → API**).

Security: every table has row-level security. You can only read your own couple's data,
and your partner's answer to a question only becomes readable once you've answered it.

## Deploy

Any static host works. Build command `npm run build`, output folder `dist`, plus the two
`VITE_SUPABASE_*` environment variables.

- **Cloudflare Pages / Netlify**: SPA routing is handled by `public/_redirects`.
- **Vercel**: handled by `vercel.json`.

PWAs must be served over HTTPS (all of these do that).

## Project layout

```
src/
  content/questions.ts   question banks (never reuse an ID)
  data/                  backend interface + Supabase and local-demo implementations
  lib/score.ts           scoring, sync score, streaks
  lib/install.ts         install-prompt / platform detection
  components/Install.tsx install sheet, banner, update toast
  pages/                 screens
supabase/migrations/     database schema + security policies
```

## Icons

Edit `public/favicon.svg`, then `npm run icons` to regenerate every PNG size.

## Next ideas

- Link an email to the anonymous account (so a lost phone doesn't lose your history)
- Push notifications ("Tishe answered today's question")
- More games and question packs
