-- 3Dlor help pages: how often each part of a help video is played, replayed, skipped and played to its end, per day
-- (founder, 7 Dec 2026: "which steps get rewatched or skipped"). A count only: no cookie, no ID, no IP, no time of day.
--
-- Who can do what:
--   * `anon` and `authenticated`: nothing (no grant, RLS on, no policy).
--   * The page sends an event to /api/help/event. That route checks with the anon key that the part is published,
--     then calls v3d_help_count() with the service key. The function is the only write path.
--   * The founder reads the counts in the SQL editor (query at the end of this file).
--
-- ⚠️ Do not `supabase db push` from this repo (see handoff.md). Apply this file by hand, after 20261124000000_v3d_help.sql.

create table public.v3d_help_counts (
  part_id uuid not null references public.v3d_help_parts (id) on delete cascade,
  day date not null default current_date,
  kind text not null check (kind in ('play', 'replay', 'skip', 'done')),
  n integer not null default 0 check (n >= 0),
  primary key (part_id, day, kind)
);

alter table public.v3d_help_counts enable row level security;
revoke all on public.v3d_help_counts from anon, authenticated;

create function public.v3d_help_count(p_part uuid, p_kind text) returns void
language sql security definer set search_path = '' as $$
  insert into public.v3d_help_counts (part_id, kind, n) values (p_part, p_kind, 1)
  on conflict (part_id, day, kind) do update set n = public.v3d_help_counts.n + 1;
$$;
revoke all on function public.v3d_help_count(uuid, text) from public, anon, authenticated;
grant execute on function public.v3d_help_count(uuid, text) to service_role;

-- The founder's view (SQL editor), last 30 days, the most skipped part first:
--   select pr.product_name, p.position + 1 as step, p.title,
--          sum(c.n) filter (where kind = 'play') as plays, sum(c.n) filter (where kind = 'replay') as replays,
--          sum(c.n) filter (where kind = 'skip') as skips, sum(c.n) filter (where kind = 'done') as finished
--   from v3d_help_counts c join v3d_help_parts p on p.id = c.part_id join v3d_help_videos v on v.id = p.video_id
--   join v3d_help_products pr on pr.id = v.product_id where c.day > current_date - 30
--   group by 1, 2, 3 order by skips desc nulls last;
