create function public.hive_counts(p_timezone text default 'America/Vancouver')
returns table (person_id uuid, week integer, total integer)
language sql
stable
set search_path = public
as $$
  select
    p.id,
    count(b.id) filter (
      where b.created_at >= date_trunc('week', now() at time zone p_timezone) at time zone p_timezone
    )::integer,
    count(b.id)::integer
  from people p
  left join buzzes b on b.person_id = p.id
  group by p.id;
$$;

revoke execute on function public.hive_counts(text) from public, anon, authenticated;
grant execute on function public.hive_counts(text) to service_role;
