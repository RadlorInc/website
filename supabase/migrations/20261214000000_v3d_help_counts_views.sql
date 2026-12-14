-- 3Dlor help pages: two more kinds in v3d_help_counts (founder, 14 Dec 2026: "one person watching one video must show
-- one view"). `start` = a video view (the first press of play on a video, once per page load), stored on the video's
-- first part. `end` = the whole video played to its end, once per page load, stored on its last part. Still a count
-- only: no cookie, no ID, no IP, no time of day. Grants, RLS and v3d_help_count() do not change.
--
-- ⚠️ Do not `supabase db push` from this repo (see handoff.md). Apply this file by hand, after
-- 20261207000000_v3d_help_counts.sql. Apply it BEFORE the code that sends `start` / `end` goes live, or those counts
-- fail the check (the route drops them, nothing breaks).

alter table public.v3d_help_counts drop constraint v3d_help_counts_kind_check;
alter table public.v3d_help_counts add constraint v3d_help_counts_kind_check
  check (kind in ('start', 'end', 'play', 'replay', 'skip', 'done'));
