# InSync backend

Hosted on [Supabase](https://supabase.com) (Postgres + Auth + Realtime). There's no custom
server: the frontend talks to Supabase directly, and row-level security (RLS) in the
database decides what each user can read and write.

## Set up a project

1. Create a Supabase project.
2. **SQL Editor**: run each file in `supabase/migrations/` in order.
3. **Authentication → Sign In / Providers**: enable **Anonymous sign-ins**.
4. **Project Settings → API**: copy the **Project URL** and **anon public key** and give
   them to the frontend (see [docs/BACKEND_API.md](../docs/BACKEND_API.md#connecting)).
   The anon key is safe to ship in the app. **Never** put the `service_role` key in the frontend.

Or with the Supabase CLI, from this folder: `supabase link --project-ref <ref>` then
`supabase db push`.

## Changing the schema

- Never edit a migration that has already been applied. Add a new file:
  `supabase/migrations/0002_<what>.sql`.
- Every new table needs `enable row level security` plus policies. With RLS on and no
  policies, nobody can access the table.
- If the change affects the frontend, update [docs/BACKEND_API.md](../docs/BACKEND_API.md) in the same commit.

## Design notes

- **Auth**: anonymous sign-in, with the display name stored in `profiles`. Accounts aren't tied
  to an email yet, so clearing the app's storage loses the account. Planned fix: let users
  link an email (`supabase.auth.updateUser({ email })`).
- **Pairing**: done by `SECURITY DEFINER` RPCs (`create_couple`, `join_couple`,
  `leave_couple`) so the rules (max 2 people, one couple per user) can't be bypassed from
  the client.
- **No peeking**: a partner's answer is only readable once you've answered the same
  question (`has_answered()` in the `answers` select policy).
- **Live updates**: Realtime *broadcast* pings on channel `couple:<couple_id>` rather than
  Postgres change streams, because RLS would hide the partner's unrevealed answers from
  change events anyway. Clients refetch when pinged.
- **Question content** lives in the frontend. The database only stores question IDs as
  text. Scoring is currently computed client-side from the rules in the API doc. Move it into
  SQL if we need server-side leaderboards or anti-cheat.
