create table public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 50),
  token_hash text not null unique,
  ntfy_topic text not null unique,
  low_stock_notified boolean not null default false
);

create table public.drops (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.people (id) on delete cascade,
  recipient_id uuid not null references public.people (id) on delete cascade,
  kind text not null check (kind in ('hive', 'direct')),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  drawn_at timestamptz,
  check (author_id <> recipient_id),
  check (kind = 'hive' or drawn_at is not null)
);

create index drops_undrawn on public.drops (recipient_id) where drawn_at is null;

create table public.buzzes (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id) on delete cascade,
  drop_id uuid references public.drops (id) on delete set null,
  created_at timestamptz not null default now()
);

create index buzzes_person_time on public.buzzes (person_id, created_at desc);

-- No policies on purpose: only the server (service_role) gets in.
alter table public.people enable row level security;
alter table public.drops enable row level security;
alter table public.buzzes enable row level security;

create function public.buzz(
  p_person_id uuid,
  p_daily_limit integer default null,
  p_timezone text default 'America/Vancouver'
)
returns table (drop_id uuid, body text, remaining integer, is_new boolean)
language plpgsql
set search_path = public
as $$
#variable_conflict use_column
declare
  v_now timestamptz;
  v_drop uuid;
  v_is_new boolean := true;
  v_day_start timestamptz;
begin
  -- One buzz at a time per person.
  perform pg_advisory_xact_lock(hashtextextended(p_person_id::text, 0));
  -- Read the clock after the lock: now() is when the transaction began.
  v_now := clock_timestamp();

  select b.drop_id into v_drop
  from buzzes b
  where b.person_id = p_person_id and b.created_at > v_now - interval '60 seconds'
  order by b.created_at desc
  limit 1;

  if found then
    v_is_new := false;
  else
    v_day_start := date_trunc('day', v_now at time zone p_timezone) at time zone p_timezone;

    if p_daily_limit is null or (
      select count(*) from buzzes b
      where b.person_id = p_person_id and b.drop_id is not null and b.created_at >= v_day_start
    ) < p_daily_limit then
      select d.id into v_drop
      from drops d
      where d.recipient_id = p_person_id and d.kind = 'hive' and d.drawn_at is null
      order by random()
      limit 1
      for update skip locked;

      if v_drop is not null then
        update drops set drawn_at = v_now where id = v_drop;
      end if;
    end if;

    insert into buzzes (person_id, drop_id, created_at) values (p_person_id, v_drop, v_now);
  end if;

  return query
  select
    v_drop,
    (select d.body from drops d where d.id = v_drop),
    (select count(*)::integer from drops d
      where d.recipient_id = p_person_id and d.kind = 'hive' and d.drawn_at is null),
    v_is_new;
end;
$$;

revoke all on public.people, public.drops, public.buzzes from anon, authenticated;
revoke execute on function public.buzz(uuid, integer, text) from public, anon, authenticated;
grant select, insert, update, delete on public.people, public.drops, public.buzzes to service_role;
grant execute on function public.buzz(uuid, integer, text) to service_role;
