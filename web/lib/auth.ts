import 'server-only'
import { eq } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { closeSession, openSession, sessionUser } from './core/account.ts'
import { getDb } from './db.ts'
import { UserError } from './errors.ts'
import { schools } from './schema.ts'

const COOKIE = 'sid'
export const botEnabled = () => !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_BOT_NAME

export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value
  return token ? sessionUser(await getDb(), token) : null
})

export async function signIn(userId: number) {
  const { token, expiresAt } = await openSession(await getDb(), userId)
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', expires: expiresAt,
  })
}
export async function signOut() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await closeSession(await getDb(), token)
  jar.delete(COOKIE)
}

/** Faqat sayt ichidagi yo'lga qaytaramiz. */
export const safePath = (p: unknown, fallback: string) =>
  typeof p === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(p) ? p : fallback

export async function requireUser(back = '/') {
  const user = await currentUser()
  if (!user) redirect(`/kirish?keyin=${encodeURIComponent(back)}`)
  if (botEnabled() && !user.phoneVerified) redirect(`/tasdiq?keyin=${encodeURIComponent(back)}`)
  return user
}

export const mySchool = cache(async () => {
  const user = await currentUser()
  if (!user) return null
  const [school] = await (await getDb()).select().from(schools).where(eq(schools.ownerId, user.id))
  return school ?? null
})

export async function requireSchool(back = '/ustoz') {
  const user = await requireUser(back)
  const school = await mySchool()
  if (!school) redirect('/maktab-ochish')
  return { user, school }
}

export async function clientIp() {
  return (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'local'
}

export type FormState = { error?: string; ok?: string } | null

/** Server action: UserError matnini formaga qaytaradi, qolgan xatolar loglarga tushadi. */
export async function guard(fn: () => Promise<FormState | void>): Promise<FormState> {
  try {
    return (await fn()) ?? { ok: 'Saqlandi' }
  } catch (e) {
    if (e instanceof UserError) return { error: e.message }
    throw e
  }
}
