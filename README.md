# InSync

A couples app with daily questions and little games that show partners how in sync they are.

## Who owns what

| Area | Owner |
| --- | --- |
| UI/UX, design, creative direction, frontend app | **Tishe** |
| Backend: database, auth, security rules, API | **David** |
| Product | TBOSS, Tishe, David |

## Repo layout

```
backend/                 Supabase backend (schema, security rules, RPCs). David.
  supabase/migrations/   SQL migrations, applied in order
  README.md              how to set up / change the backend
docs/
  BACKEND_API.md         how the frontend talks to the backend (start here, Tishe)
AGENTS.md                context for AI coding assistants (CLAUDE.md points to it)
```

The frontend doesn't exist yet. Tishe decides its stack and where it lives, e.g. `app/`.
