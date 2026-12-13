'use client'

import { useEffect } from 'react'

/** ?t=<s> (a step link, or a key moment from Google): start the video there. The page's own video is #video. */
export function SeekOnLoad({ start }: { start: number }) {
  useEffect(() => {
    const v = document.getElementById('video') as HTMLVideoElement | null
    if (!v || !start) return
    const go = () => { v.currentTime = start }
    if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true })
    return () => v.removeEventListener('loadedmetadata', go)
  }, [start])
  return null
}
