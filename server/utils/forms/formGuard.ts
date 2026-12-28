import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

// Part of the « Formulaire » feature (files listed in shared/types/forms.ts).
//
// Invisible anti-spam, same logic as jav.website (no captcha):
// 1. Signed token: the browser asks /api/form/token when the form appears.
//    It holds the time it was issued, HMAC-signed — a robot posting straight
//    to the API has none and cannot make one.
// 2. Fill time: a person takes several seconds, a robot a few milliseconds.
//    A token too recent (or more than a day old) is refused.
// 3. Honeypot: a « website » field hidden from people, filled by robots.
// A robot gets « success » and nothing is sent, so it learns nothing.

const MIN_FILL_TIME_MS = 3_000
const MAX_TOKEN_AGE_MS = 24 * 60 * 60 * 1000

function secret(): string {
  const { secret, resendApiKey } = useRuntimeConfig().forms
  // NUXT_FORMS_SECRET, else derived from the Resend key (already a server
  // secret); a fixed one only in `nuxt dev`.
  const value = secret || resendApiKey || (import.meta.dev ? 'dev' : '')
  if (!value) throw new Error('Form secret missing (NUXT_FORMS_SECRET)')
  return `form-guard:${value}`
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url')
}

export function createFormToken(): string {
  const payload = `${Date.now()}.${randomBytes(8).toString('base64url')}`
  return `${payload}.${sign(payload)}`
}

export type FormGuardResult = { ok: true } | { ok: false, reason: string }

export function checkFormGuard(token: string, honeypot: string): FormGuardResult {
  if (honeypot.trim() !== '') return { ok: false, reason: 'honeypot filled' }

  const parts = token.split('.')
  if (parts.length !== 3) return { ok: false, reason: 'no token' }

  const [issuedAt, nonce, signature] = parts as [string, string, string]
  const expected = Buffer.from(sign(`${issuedAt}.${nonce}`))
  const received = Buffer.from(signature)
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return { ok: false, reason: 'bad signature' }
  }

  const age = Date.now() - Number(issuedAt)
  if (!Number.isFinite(age) || age < MIN_FILL_TIME_MS) return { ok: false, reason: `sent too fast (${age} ms)` }
  if (age > MAX_TOKEN_AGE_MS) return { ok: false, reason: 'token expired' }

  return { ok: true }
}
