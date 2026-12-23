'use server'
import { and, eq, isNull } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { clientIp, currentUser, guard, mySchool, requireUser, safePath, signIn, signOut, type FormState } from '@/lib/auth'
import * as acc from '@/lib/core/account'
import { placeOrder } from '@/lib/core/commerce'
import * as learn from '@/lib/core/learning'
import { getDb } from '@/lib/db'
import { UserError } from '@/lib/errors'
import { palette, PALETTES } from '@/lib/adras'
import { parsePhone } from '@/lib/format'
import type { Answers } from '@/lib/quiz'
import { comments, notifications, schools, users } from '@/lib/schema'

const s = (d: FormData, k: string) => String(d.get(k) ?? '')
const paletteKey = (v: string) => (Object.hasOwn(PALETTES, v) && palette(v) ? v : 'anor')

export async function loginAction(_: FormState, d: FormData) {
  return guard(async () => {
    const user = await acc.login(await getDb(), s(d, 'phone'), s(d, 'password'), await clientIp())
    await signIn(user.id)
    redirect(safePath(d.get('keyin'), user.role === 'teacher' ? '/ustoz' : user.role === 'admin' ? '/admin' : '/oqish'))
  })
}
export async function registerAction(_: FormState, d: FormData) {
  return guard(async () => {
    const db = await getDb()
    await acc.limit(db, `register:${await clientIp()}`, 10, 60)
    const isTeacher = d.has('school')
    const user = await acc.register(db, { name: s(d, 'name'), phone: s(d, 'phone'), password: s(d, 'password'), school: isTeacher ? s(d, 'school') : undefined })
    if (isTeacher) await db.update(schools).set({ palette: paletteKey(s(d, 'palette')) }).where(eq(schools.ownerId, user.id))
    await signIn(user.id)
    redirect(isTeacher ? '/ustoz' : safePath(d.get('keyin'), '/kurslar'))
  })
}
/** Hisobi bor o'quvchi ham maktab ocha oladi. */
export async function openSchoolAction(_: FormState, d: FormData) {
  return guard(async () => {
    const user = await requireUser('/maktab-ochish')
    if (await mySchool()) redirect('/ustoz')
    const name = s(d, 'school').trim().slice(0, 60)
    if (name.length < 2) throw new UserError('Maktabingizga nom bering.')
    const db = await getDb()
    await db.insert(schools).values({ ownerId: user.id, name, handle: await acc.freeHandle(db, name), palette: paletteKey(s(d, 'palette')) })
    if (user.role === 'student') await db.update(users).set({ role: 'teacher' }).where(eq(users.id, user.id))
    redirect('/ustoz')
  })
}
export async function logoutAction() {
  await signOut()
  redirect('/')
}

const botLink = (token: string) => `https://t.me/${process.env.TELEGRAM_BOT_NAME}?start=${token}`

export async function startVerify() {
  const user = await currentUser()
  if (!user) redirect('/kirish')
  const db = await getDb()
  await acc.limit(db, `verify:${user.id}`, 10, 60)
  redirect(botLink(await acc.startCheck(db, user.id, 'verify')))
}
export async function startReset(_: FormState, d: FormData) {
  return guard(async () => {
    const db = await getDb()
    await acc.limit(db, `reset:${await clientIp()}`, 8, 60)
    const phone = parsePhone(s(d, 'phone'))
    const [user] = phone ? await db.select({ id: users.id }).from(users).where(eq(users.phone, phone)) : []
    if (!user) throw new UserError('Bu raqam bilan hisob topilmadi.')
    redirect(`/parol?t=${await acc.startCheck(db, user.id, 'reset')}`)
  })
}
export async function finishReset(token: string, _: FormState, d: FormData) {
  return guard(async () => {
    await signIn(await acc.resetPassword(await getDb(), token, s(d, 'password')))
    redirect('/hisob')
  })
}
export async function saveAccount(_: FormState, d: FormData) {
  return guard(async () => {
    const user = await requireUser('/hisob')
    const name = s(d, 'name').trim().slice(0, 80)
    if (name.length < 2) throw new UserError('Ismingizni yozing.')
    await (await getDb()).update(users).set({ name }).where(eq(users.id, user.id))
    revalidatePath('/hisob')
  })
}
export async function changePassword(_: FormState, d: FormData) {
  return guard(async () => {
    const user = await requireUser('/hisob')
    const db = await getDb()
    await acc.limit(db, `password:${user.id}`, 8, 15)
    if (!(await acc.checkPassword(s(d, 'old').slice(0, 200), user.passwordHash))) throw new UserError('Hozirgi parol notoʻgʻri.')
    await db.update(users).set({ passwordHash: await acc.hashPassword(acc.requirePassword(s(d, 'password'))) }).where(eq(users.id, user.id))
    return { ok: 'Parol almashtirildi' }
  })
}

export async function buy(courseId: number, tariffId: number, _: FormState, d: FormData) {
  return guard(async () => {
    const user = await requireUser()
    const id = s(d, 'receipt')
    const r = await placeOrder(await getDb(), user, { courseId, tariffId, receiptId: /^[0-9a-f-]{36}$/.test(id) ? id : null })
    revalidatePath('/', 'layout')
    if (r === 'enrolled') redirect('/oqish')
    return { ok: 'Chek yuborildi' }
  })
}

export async function sendQuiz(lessonId: number, answers: Answers) {
  const user = await requireUser()
  try {
    if (!answers || typeof answers !== 'object' || JSON.stringify(answers).length > 200_000) throw new UserError('Javob notoʻgʻri.')
    const r = await learn.submitQuiz(await getDb(), user, lessonId, answers)
    revalidatePath('/oqish', 'layout')
    return r
  } catch (e) {
    if (e instanceof UserError) return { error: e.message }
    throw e
  }
}
export async function finishLesson(lessonId: number, next: string, _: FormState) {
  return guard(async () => {
    await learn.completeLesson(await getDb(), await requireUser(), lessonId)
    revalidatePath('/oqish', 'layout')
    redirect(safePath(next, '/oqish'))
  })
}
export async function addComment(lessonId: number, parentId: number | null, _: FormState, d: FormData) {
  return guard(async () => {
    const user = await requireUser()
    const db = await getDb()
    const open = await learn.openLesson(db, user, lessonId)
    if (!open?.allowed || !(open.enrollment || open.isOwner)) throw new UserError('Savol berish uchun kursga yoziling.')
    const text = s(d, 'text').trim().slice(0, 3000)
    if (!text) throw new UserError('Matn yozing.')
    await acc.limit(db, `comment:${user.id}`, 30, 60)
    let parent: typeof comments.$inferSelect | undefined
    if (parentId) {
      [parent] = await db.select().from(comments).where(and(eq(comments.id, parentId), eq(comments.lessonId, lessonId)))
      if (!parent) throw new UserError('Savol topilmadi.')
    }
    await db.insert(comments).values({ lessonId, authorId: user.id, parentId: parent ? parent.parentId ?? parent.id : null, text })
    const target = parent ? parent.authorId : open.school.ownerId
    const href = `/oqish/${open.course.slug}/${lessonId}#savollar`
    if (target !== user.id) await db.insert(notifications).values({
      userId: target, title: parent ? 'Savolingizga javob keldi' : 'Darsda yangi savol', body: `${user.name}: ${text}`.slice(0, 200), href,
    })
    revalidatePath(`/oqish/${open.course.slug}/${lessonId}`)
  })
}
export async function readNotifications() {
  const user = await requireUser()
  await (await getDb()).update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)))
  revalidatePath('/', 'layout')
}
