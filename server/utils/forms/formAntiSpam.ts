import type { H3Event } from 'h3'

const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 5

const hits = new Map<string, number[]>()

/**
 * At most 5 sends per 10 minutes per address. Kept in memory: on Vercel each
 * instance counts on its own, so this slows a flood without stopping it —
 * Cloudflare Turnstile is the next step if spam shows up.
 */
export function isRateLimited(event: H3Event): boolean {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter(time => now - time < WINDOW_MS)

  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent)
    return true
  }

  hits.set(ip, [...recent, now])
  return false
}
