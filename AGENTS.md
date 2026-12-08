# AGENTS.md: context for AI coding assistants

InSync is a couples app: daily questions and small games (a "How well do you know me?"
quiz, "This or that") that score how in sync two partners are.

## Team and ownership. Respect these boundaries.

- **Tishe**: UI/UX, design, creative direction, the frontend app, and question content.
- **David**: backend (`backend/`): database schema, auth, security rules, RPCs.
- **TBOSS**: product, co-founder.

When working on Tishe's machine you are helping with the **frontend**:
- **Don't** edit `backend/` or write SQL migrations. If the frontend needs a backend
  change (new field, new RPC, different rule), write the request down for David, for
  example in a `docs/requests/` note or an issue, and work against the current API in the meantime.
- **Don't** make design decisions on Tishe's behalf (colors, layout, copy, flows).
  Ask, or follow her designs.

## Backend facts (read docs/BACKEND_API.md before writing data code)

- Supabase, used directly from the client with `@supabase/supabase-js`. No custom server.
- Config: `SUPABASE_URL` and `SUPABASE_ANON_KEY`, both safe for the client. Never use or
  ask for the `service_role` key in frontend code.
- Auth is anonymous sign-in plus a `profiles.display_name`.
- Pairing goes only through the RPCs `create_couple`, `join_couple(p_code)` and `leave_couple`.
- Answers are insert-only. A partner's answer is hidden by the database until the current
  user has answered the same question, so don't build client-side hiding on the assumption the data is there.
- Use `round_progress()` for "partner answered" / "x of n" states.
- Live updates use Realtime broadcast pings on `couple:<couple_id>`, event `changed`, with no payload. Refetch on ping and on app foreground.
- Question text and options live in the frontend, and the database stores only question IDs.
  Never reuse a shipped question ID for different content.
- Scoring rules are in docs/BACKEND_API.md under "Scoring rules".

## Repo

```
backend/supabase/migrations/   SQL, applied in order (David)
docs/BACKEND_API.md            frontend ↔ backend contract
```

Commits go straight to `main` for now. Keep commits focused, and don't commit `.env` files.
