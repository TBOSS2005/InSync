# InSync backend API

How the frontend talks to the backend. The backend is Supabase, used directly from the
app through [`@supabase/supabase-js`](https://supabase.com/docs/reference/javascript)
(JS/TS) or any other Supabase client library (Flutter, Swift and Kotlin all exist).
There's no custom REST server. The schema lives in
[`backend/supabase/migrations/`](../backend/supabase/migrations/).

Backend owner: **David**. If something here doesn't fit the design, ask for a change
rather than working around it.

---

## Connecting

David provides two values. Put them in the frontend's env config:

```
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_ANON_KEY=<anon public key>
```

```ts
import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
```

The anon key is meant to be public. Security comes from database rules, not from hiding the key.

---

## Concepts

| Thing | Meaning |
| --- | --- |
| **profile** | A user's display name. One per user. |
| **couple** | Two users linked together. Has a 6-character `invite_code`. A user is in at most one couple. |
| **round** | One play-through: today's daily question, or one game of quiz / this-or-that. Holds the list of question IDs. |
| **answer** | One user's pick for one question in one round. |

`kind` is one of `'daily'`, `'quiz'` (How well do you know me?) and `'tot'` (This or that).

---

## 1. Sign up / sign in

Users sign in anonymously (no email or password) and pick a display name.

```ts
// First launch
const { data, error } = await supabase.auth.signInAnonymously()
await supabase.from('profiles').upsert({ id: data.user!.id, display_name: 'Tishe' })

// Later launches: the session persists automatically
const { data: { session } } = await supabase.auth.getSession()
// session === null → show onboarding

// Rename
await supabase.from('profiles').update({ display_name: 'New name' }).eq('id', userId)
```

- `display_name`: 1–40 characters.
- ⚠️ Signing out or clearing storage permanently loses an anonymous account. Warn users
  before they sign out. Linking an email is planned.

## 2. Pairing

```ts
// Partner A: create a couple → returns the invite code, e.g. "G8KMUW"
const { data: code, error } = await supabase.rpc('create_couple')

// Partner B: join with the code (case-insensitive, whitespace trimmed)
const { data: coupleId, error } = await supabase.rpc('join_couple', { p_code: 'g8kmuw' })

// Either partner: leave. When the last member leaves, the couple and ALL its history are deleted.
await supabase.rpc('leave_couple')
```

Errors (`error.message` contains):

| Text | Show the user |
| --- | --- |
| `invalid code` | That code doesn't match anyone |
| `couple is full` | That couple already has two people |
| `already paired` | You're already paired |
| `not signed in` | (sign in first) |

Invite links are up to the frontend, e.g. `https://<app>/join/G8KMUW` → sign up if needed → `join_couple`.

### Reading the couple

```ts
const { data: me } = await supabase.from('couple_members').select('couple_id').eq('user_id', userId).maybeSingle()
// me === null → not paired yet

const { data: couple }  = await supabase.from('couples').select('id, invite_code').eq('id', me.couple_id).single()
const { data: members } = await supabase.from('couple_members').select('user_id, joined_at').eq('couple_id', me.couple_id)
const { data: names }   = await supabase.from('profiles').select('id, display_name').in('id', members.map(m => m.user_id))
```

`members.length === 1` → still waiting for the partner (show the invite code).
`members.length === 2` → paired.

## 3. Rounds

```ts
// Daily question: one round per couple per day. Upsert so both partners get the same round.
await supabase.from('rounds').upsert(
  { couple_id, kind: 'daily', key: '2026-12-08', question_ids: ['d017'], created_by: userId },
  { onConflict: 'couple_id,kind,key', ignoreDuplicates: true },
)
const { data: round } = await supabase.from('rounds').select('*')
  .eq('couple_id', couple_id).eq('kind', 'daily').eq('key', '2026-12-08').single()

// New game (quiz / tot): random key
const { data: round } = await supabase.from('rounds')
  .insert({ couple_id, kind: 'quiz', key: crypto.randomUUID(), question_ids: ['q003', 'q011'], created_by: userId })
  .select('*').single()

// All rounds for the couple, newest first
const { data: rounds } = await supabase.from('rounds').select('*').order('created_at', { ascending: false })
```

- `key` for daily rounds = the **local date** `YYYY-MM-DD`.
- Question IDs are any strings. The questions themselves (text, options) live in the
  **frontend**, so design owns the content. Rule: once an ID has shipped, never reuse it for a
  different question, because old answers point to it.

## 4. Answers

```ts
await supabase.from('answers').upsert(
  [
    { round_id, couple_id, user_id: userId, question_id: 'q003', self_choice: 2, guess_choice: 0 },
    { round_id, couple_id, user_id: userId, question_id: 'q011', self_choice: 1, guess_choice: 1 },
  ],
  { onConflict: 'round_id,user_id,question_id', ignoreDuplicates: true },
)
```

- `self_choice`: index of the option the user picked for themselves (0-based).
- `guess_choice`: **quiz only**, the index the user thinks their partner picked. `null` otherwise.
- Answers are **final**: they can't be updated or deleted, and re-submitting is ignored.

### 🔒 Visibility rule (enforced by the database)

| Whose answer | Visible when |
| --- | --- |
| Yours | Always |
| Partner's | Only after **you** have answered that same question in that round |

So the reveal comes for free: read the answers, and if the partner's row is missing they
either haven't answered or you haven't yet.

```ts
const { data: answers } = await supabase.from('answers')
  .select('round_id, user_id, question_id, self_choice, guess_choice')
  .eq('round_id', round_id)
```

### Progress without revealing answers

To show things like "Tishe answered, your turn" or "Waiting for David (3/6)":

```ts
const { data } = await supabase.rpc('round_progress')
// → [{ round_id, user_id, answered: 3 }, ...]  for every round in the couple
```

A round is **complete** when both members' `answered` equals `question_ids.length`.

## 5. Live updates

When one partner does something, tell the other device to refetch:

```ts
const channel = supabase.channel(`couple:${couple_id}`, { config: { broadcast: { self: false } } })
channel.on('broadcast', { event: 'changed' }, () => refetch()).subscribe()

// after any write (joining, creating a round, submitting answers):
channel.send({ type: 'broadcast', event: 'changed', payload: {} })
```

Pings carry no data. Also refetch when the app comes back to the foreground, because
pings sent while the app was closed are missed.

---

## Scoring rules

Computed in the frontend from a complete round's answers (both partners visible):

| Kind | Per-round score |
| --- | --- |
| `daily` | 100 if both picked the same option, else 0 |
| `tot` | % of questions where both picked the same side |
| `quiz` | % of correct guesses: (A's guesses that match B's picks + B's guesses that match A's picks) ÷ (2 × questions) |

- **Sync score**: the average of the last 30 complete rounds (all kinds).
- **Streak**: consecutive days with a complete `daily` round. If today isn't done yet,
  the streak counts back from yesterday rather than breaking.

If you want different scoring, say so. It can move server-side.

---

## Tables (reference)

| Table | Columns | You can |
| --- | --- | --- |
| `profiles` | `id` (= auth user id), `display_name`, `created_at` | read self + partner; insert/update self |
| `couples` | `id`, `invite_code`, `created_by`, `created_at` | read own couple |
| `couple_members` | `couple_id`, `user_id`, `joined_at` | read own couple's members |
| `rounds` | `id`, `couple_id`, `kind`, `key`, `question_ids` (text[]), `created_by`, `created_at` | read/insert for own couple |
| `answers` | `id`, `round_id`, `couple_id`, `user_id`, `question_id`, `self_choice`, `guess_choice`, `created_at` | insert own; read per visibility rule |

RPCs: `create_couple()`, `join_couple(p_code)`, `leave_couple()`, `round_progress()`.

Anything not listed is blocked.
