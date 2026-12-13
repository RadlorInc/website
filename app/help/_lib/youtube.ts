/**
 * The 3Dlor YouTube video of each help video, so the help pages and YouTube point to each other (founder, 13 Dec 2026:
 * no MP4 on the site; video results come through YouTube). Pure: no I/O, used by the page (server) and the player.
 *
 * Key: the video's `model_id` (the video key in the 3Dlor samples, e.g. `ipseal`; it stays the same when a product is
 * uploaded again, the database id does not). Value: the id of the LONG YouTube video (not the Short), from
 * ~/Radlor/review/posts-2026-12.md. No migration, no database column.
 *
 * ⚠️ ONLY PUBLIC VIDEOS. A scheduled video is private until it publishes, and a link to it shows "Video unavailable".
 * Check it is public before adding it:
 *   curl -s -o /dev/null -w '%{http_code}' "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json"
 *   200 = public (add it); 401/403/404 = not yet.
 * TO ADD ONE: one line `<model_id>: '<youtube id>',` below. The page shows "Watch on YouTube ↗" for it after the deploy.
 *
 * Waiting (13 Dec 2026, 21:30 IST), add each when it is public:
 *   bvclean   'sIzBiYG7M1c'  scheduled Sun 13 Dec 8:30 PM ET
 *   bvgrinder '-4SR7wiabt4'  scheduled
 *   ipvalves, ipfirst, ipcook, iprelease, ipclean, ipfix, bvdescale, bvburr: uploaded by the task
 *   `3dlor-youtube-remaining-12` (14 Dec 02:00 IST), then scheduled 15-23 Dec; their links go into posts-2026-12.md.
 *   The 8 Wave 1 products and the 6 new Breville videos: no YouTube uploads yet (posting is on hold).
 */
export const YOUTUBE: Readonly<Record<string, string>> = {
  ipseal: 'WosXOaRIgsQ',   // Instant Pot Duo 6 qt: how to clean and refit the sealing ring (public 12 Dec)
}

export const YOUTUBE_CHANNEL = 'https://www.youtube.com/@3dlor'

/** The watch URL of a help video's YouTube twin, or null. */
export function youtubeUrl(modelId: string): string | null {
  const id = Object.hasOwn(YOUTUBE, modelId) ? YOUTUBE[modelId] : undefined
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : null
}
