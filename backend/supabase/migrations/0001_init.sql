-- InSync initial schema.
-- Run in the Supabase SQL editor (or `supabase db push`). Requires Anonymous sign-ins
-- to be enabled: Authentication -> Sign In / Providers -> Anonymous.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at   timestamptz not null default now()
);

create table public.couples (
  id          uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  created_by  uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- A user belongs to at most one couple; a couple has at most two members
-- (enforced in join_couple).
create table public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id   uuid not null unique references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

-- One play-through of something: today's daily question, a quiz, a this-or-that set.
create table public.rounds (
  id           uuid primary key default gen_random_uuid(),
  couple_id    uuid not null references public.couples (id) on delete cascade,
  kind         text not null check (kind in ('daily', 'quiz', 'tot')),
  key          text not null,                 -- 'YYYY-MM-DD' for daily, random for games
  question_ids text[] not null,
  created_by   uuid not null references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  unique (couple_id, kind, key)
);

create table public.answers (
  id          uuid primary key default gen_random_uuid(),
  round_id    uuid not null references public.rounds (id) on delete cascade,
  couple_id   uuid not null references public.couples (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  self_choice  smallint not null,             -- the option this user picked for themself
  guess_choice smallint,                      -- quiz only: what they think their partner picked
  created_at  timestamptz not null default now(),
  unique (round_id, user_id, question_id)
);

create index answers_couple_idx on public.answers (couple_id, created_at desc);
create index rounds_couple_idx  on public.rounds  (couple_id, created_at desc);

-- ---------------------------------------------------------------- helpers
-- SECURITY DEFINER so policies can use them without recursing into RLS.

create function public.my_couple_id() returns uuid
language sql stable security definer set search_path = public as $$
  select couple_id from couple_members where user_id = auth.uid()
$$;

create function public.has_answered(p_round uuid, p_question text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from answers
    where round_id = p_round and question_id = p_question and user_id = auth.uid()
  )
$$;

-- ---------------------------------------------------------------- RLS

alter table public.profiles       enable row level security;
alter table public.couples        enable row level security;
alter table public.couple_members enable row level security;
alter table public.rounds         enable row level security;
alter table public.answers        enable row level security;

create policy "read self and partner" on public.profiles for select using (
  id = auth.uid()
  or id in (select user_id from couple_members where couple_id = public.my_couple_id())
);
create policy "insert self" on public.profiles for insert with check (id = auth.uid());
create policy "update self" on public.profiles for update using (id = auth.uid());

create policy "read own couple" on public.couples for select using (id = public.my_couple_id());

create policy "read own couple members" on public.couple_members for select
  using (couple_id = public.my_couple_id());

create policy "read own rounds" on public.rounds for select
  using (couple_id = public.my_couple_id());
create policy "create own rounds" on public.rounds for insert
  with check (couple_id = public.my_couple_id() and created_by = auth.uid());

-- Your own answers are always visible; your partner's only once you have answered
-- the same question, so nobody can peek before committing.
create policy "read answers" on public.answers for select using (
  couple_id = public.my_couple_id()
  and (user_id = auth.uid() or public.has_answered(round_id, question_id))
);
create policy "insert own answers" on public.answers for insert with check (
  user_id = auth.uid()
  and couple_id = public.my_couple_id()
  and exists (select 1 from rounds r where r.id = round_id and r.couple_id = answers.couple_id)
);

-- ---------------------------------------------------------------- pairing RPCs

create function public.create_couple() returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_id   uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from couple_members where user_id = auth.uid()) then
    raise exception 'already paired';
  end if;
  loop
    -- 6 chars, no lookalikes (0/O, 1/I/L)
    v_code := (
      select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (floor(random() * 31) + 1)::int, 1), '')
      from generate_series(1, 6)
    );
    exit when not exists (select 1 from couples where invite_code = v_code);
  end loop;
  insert into couples (invite_code, created_by) values (v_code, auth.uid()) returning id into v_id;
  insert into couple_members (couple_id, user_id) values (v_id, auth.uid());
  return v_code;
end $$;

create function public.join_couple(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from couple_members where user_id = auth.uid()) then
    raise exception 'already paired';
  end if;
  select id into v_id from couples where invite_code = upper(trim(p_code)) for update;
  if v_id is null then raise exception 'invalid code'; end if;
  if (select count(*) from couple_members where couple_id = v_id) >= 2 then
    raise exception 'couple is full';
  end if;
  insert into couple_members (couple_id, user_id) values (v_id, auth.uid());
  return v_id;
end $$;

create function public.leave_couple() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := public.my_couple_id();
begin
  if v_id is null then return; end if;
  delete from couple_members where couple_id = v_id and user_id = auth.uid();
  -- Last one out takes the couple (and its rounds/answers) with them.
  delete from couples c where c.id = v_id
    and not exists (select 1 from couple_members m where m.couple_id = v_id);
end $$;

revoke all on function public.create_couple() from public, anon;
revoke all on function public.join_couple(text) from public, anon;
revoke all on function public.leave_couple() from public, anon;
grant execute on function public.create_couple() to authenticated;
grant execute on function public.join_couple(text) to authenticated;
grant execute on function public.leave_couple() to authenticated;

-- ---------------------------------------------------------------- progress
-- How many questions each member has answered per round, without revealing the
-- answers themselves (so the app can say "Tishe is done, your turn").

create function public.round_progress() returns table (round_id uuid, user_id uuid, answered int)
language sql stable security definer set search_path = public as $$
  select a.round_id, a.user_id, count(*)::int
  from answers a
  where a.couple_id = public.my_couple_id()
  group by a.round_id, a.user_id
$$;

revoke all on function public.round_progress() from public, anon;
grant execute on function public.round_progress() to authenticated;

-- Live updates use a Realtime broadcast channel named after the couple id
-- ("couple:<id>"): clients ping it after writing and refetch when pinged.
-- No table is added to the realtime publication.
