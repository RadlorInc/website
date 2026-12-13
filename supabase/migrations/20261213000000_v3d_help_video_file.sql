-- 3Dlor help pages: one MP4 per help video, for Google video results (13 Dec 2026).
--
-- Google indexes a video only from a "watch page" whose main purpose is ONE video in a <video>, <iframe>, <embed> or
-- <object> element, loaded with the page (developers.google.com/search/docs/appearance/video). The live 3D player is a
-- canvas, so Search Console says "No video indexed". Each help video now gets a rendered MP4 (the same film and voice)
-- and its own watch page /help/<brand>/<product>/<video>; the VideoObject there names the file in contentUrl.
--
-- video_path: the MP4 in the private bucket v3d-help (<brand>/<product>/<position>-video.mp4), streamed by
-- /help/<brand>/<product>/<video>/video.mp4 after an anon (published) read, like the voice. Null: no watch page yet.
-- Written by scripts/help-video-upload.mjs; scripts/help-upload.mjs carries it over when it replaces the videos.
--
-- ⚠️ Do not `supabase db push` from this repo (see handoff.md). Apply this file by hand.

alter table public.v3d_help_videos
  add column video_path text check (char_length(video_path) <= 300),
  add column video_width integer check (video_width between 16 and 4096),
  add column video_height integer check (video_height between 16 and 4096);

-- MP4 in the bucket; the web copies are kept under 20 MB by help-video-upload.mjs, so the size limit stays.
update storage.buckets
  set allowed_mime_types = array['audio/mpeg', 'audio/mp4', 'image/webp', 'image/jpeg', 'image/png', 'text/javascript', 'video/mp4']
  where id = 'v3d-help';
