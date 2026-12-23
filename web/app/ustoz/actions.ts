'use server'
import { and, asc, eq, inArray, max } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { guard, requireSchool, requireUser, type FormState } from '@/lib/auth'
import { PALETTES } from '@/lib/adras'
import { cleanBlocks } from '@/lib/blocks'
import { cleanTariffs, notify, reviewOrder, saveTariffs, slugTaken } from '@/lib/core/commerce'
import { reviewAttempt } from '@/lib/core/learning'
import { getDb } from '@/lib/db'
import { UserError } from '@/lib/errors'
import { isHandle, slugify } from '@/lib/format'
import { cleanQuestions } from '@/lib/quiz'
import { courses, enrollments, files, lessons, modules, orders, schools, tariffs } from '@/lib/schema'

const s = (d: FormData, k: string, n = 200) => String(d.get(k) ?? '').trim().slice(0, n)

async function ownCourse(id: number) {
  const { school, user } = await requireSchool()
  const db = await getDb()
  const [course] = await db.select().from(courses).where(and(eq(courses.id, id), eq(courses.schoolId, school.id)))
  if (!course) throw new UserError('Kurs topilmadi.')
  return { db, school, user, course }
}
async function ownModule(id: number) {
  const { school } = await requireSchool()
  const db = await getDb()
  const [row] = await db.select({ mod: modules, course: courses }).from(modules).innerJoin(courses, eq(courses.id, modules.courseId))
    .where(and(eq(modules.id, id), eq(courses.schoolId, school.id)))
  if (!row) throw new UserError('Modul topilmadi.')
  return { db, ...row }
}
async function ownLesson(id: number) {
  const { school } = await requireSchool()
  const db = await getDb()
  const [row] = await db.select({ lesson: lessons, course: courses }).from(lessons).innerJoin(modules, eq(modules.id, lessons.moduleId))
    .innerJoin(courses, eq(courses.id, modules.courseId)).where(and(eq(lessons.id, id), eq(courses.schoolId, school.id)))
  if (!row) throw new UserError('Dars topilmadi.')
  return { db, ...row }
}
async function ownImage(id: string, userId: number) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null
  const [f] = await (await getDb()).select().from(files).where(and(eq(files.id, id), eq(files.ownerId, userId), eq(files.access, 'public')))
  return f?.id ?? null
}
const refresh = (courseId: number) => revalidatePath(`/ustoz/kurslar/${courseId}`, 'layout')

/* Cheklar va javoblar */
export async function approveOrder(id: number, _: FormState) {
  return guard(async () => { const { user } = await requireSchool(); await reviewOrder(await getDb(), user.id, id, true); revalidatePath('/ustoz', 'layout') })
}
export async function rejectOrder(id: number, _: FormState, d: FormData) {
  return guard(async () => { const { user } = await requireSchool(); await reviewOrder(await getDb(), user.id, id, false, s(d, 'reason')); revalidatePath('/ustoz', 'layout') })
}
export async function gradeAttempt(id: number, answerIds: string[], _: FormState, d: FormData) {
  return guard(async () => {
    const { user } = await requireSchool()
    const marks = Object.fromEntries(answerIds.flatMap(a => { const v = d.get(`m-${a}`); return v === 'ha' ? [[a, true]] : v === 'yoq' ? [[a, false]] : [] }))
    await reviewAttempt(await getDb(), user.id, id, marks, s(d, 'comment', 1000))
    revalidatePath('/ustoz', 'layout')
  })
}

/* Kurs */
export async function createCourse(_: FormState, d: FormData) {
  return guard(async () => {
    const { school } = await requireSchool()
    const db = await getDb()
    const title = s(d, 'title', 120)
    if (title.length < 3) throw new UserError('Kurs nomini yozing.')
    const base = slugify(title) || 'kurs'
    let slug = base
    for (let n = 2; await slugTaken(db, slug); n++) slug = `${base}-${n}`
    const [course] = await db.insert(courses).values({ schoolId: school.id, title, slug }).returning()
    await db.insert(modules).values({ courseId: course.id, title: '1-modul', position: 0 })
    redirect(`/ustoz/kurslar/${course.id}`)
  })
}
export async function saveCourse(id: number, _: FormState, d: FormData) {
  return guard(async () => {
    const { db, user } = await ownCourse(id)
    const title = s(d, 'title', 120)
    if (title.length < 3) throw new UserError('Kurs nomini yozing.')
    const seats = s(d, 'seatLimit') ? Number(s(d, 'seatLimit')) : null
    if (seats !== null && (!Number.isInteger(seats) || seats < 1 || seats > 1_000_000)) throw new UserError('Oʻrinlar soni 1 dan katta butun son boʻlsin.')
    let raw: unknown
    try { raw = JSON.parse(String(d.get('tariffs'))) } catch { throw new UserError('Tariflar notoʻgʻri.') }
    const rows = cleanTariffs(raw)
    await db.update(courses).set({
      title, summary: s(d, 'summary', 300), description: s(d, 'description', 8000), category: s(d, 'category', 40), level: s(d, 'level', 40),
      outcomes: String(d.get('outcomes') ?? '').split('\n').map(o => o.replace(/^[-•]\s*/, '').trim().slice(0, 160)).filter(Boolean).slice(0, 12),
      sequential: d.has('sequential'), unlisted: d.has('unlisted'), seatLimit: seats, coverId: await ownImage(s(d, 'cover'), user.id),
    }).where(eq(courses.id, id))
    await saveTariffs(db, id, rows)
    refresh(id)
  })
}
export async function publishCourse(id: number, on: boolean, _: FormState) {
  return guard(async () => {
    const { db, school, course } = await ownCourse(id)
    if (on) {
      if (!school.approved) throw new UserError('Maktabingiz hali tasdiqlanmagan. Tasdiqlangach sotuvga chiqara olasiz.')
      const price = await db.select().from(tariffs).where(eq(tariffs.courseId, course.id))
      if (!price.length) throw new UserError('Avval sozlamalarda tarif va narx kiriting.')
      if (price.some(t => t.price > 0) && !school.cardNumber) throw new UserError('Avval “Maktab” boʻlimida toʻlov kartangizni kiriting.')
      const [any] = await db.select({ id: lessons.id }).from(lessons).innerJoin(modules, eq(modules.id, lessons.moduleId)).where(eq(modules.courseId, course.id)).limit(1)
      if (!any) throw new UserError('Avval kamida bitta dars qoʻshing.')
    }
    await db.update(courses).set({ status: on ? 'published' : 'draft' }).where(eq(courses.id, id))
    refresh(id)
  })
}
export async function deleteCourse(id: number, _: FormState) {
  return guard(async () => {
    const { db } = await ownCourse(id)
    const [[a], [b]] = await Promise.all([
      db.select({ id: enrollments.id }).from(enrollments).where(eq(enrollments.courseId, id)).limit(1),
      db.select({ id: orders.id }).from(orders).where(eq(orders.courseId, id)).limit(1)])
    if (a || b) throw new UserError('Bu kursda oʻquvchi yoki toʻlov bor, uni oʻchirib boʻlmaydi. Sotuvdan olib qoʻying.')
    await db.delete(courses).where(eq(courses.id, id))
    redirect('/ustoz/kurslar')
  })
}

/* Modul va darslar */
export async function addModule(courseId: number, _: FormState, d: FormData) {
  return guard(async () => {
    const { db } = await ownCourse(courseId)
    const [{ p }] = await db.select({ p: max(modules.position) }).from(modules).where(eq(modules.courseId, courseId))
    await db.insert(modules).values({ courseId, title: s(d, 'title') || 'Yangi modul', position: (p ?? -1) + 1 })
    refresh(courseId)
  })
}
export async function renameModule(id: number, title: string) {
  const { db, course } = await ownModule(id)
  if (title.trim()) await db.update(modules).set({ title: title.trim().slice(0, 200) }).where(eq(modules.id, id))
  refresh(course.id)
}
export async function deleteModule(id: number, _: FormState) {
  return guard(async () => {
    const { db, course } = await ownModule(id)
    if ((await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.moduleId, id)).limit(1)).length) throw new UserError('Avval moduldagi darslarni oʻchiring yoki koʻchiring.')
    await db.delete(modules).where(eq(modules.id, id))
    refresh(course.id)
  })
}
export async function moveModule(id: number, by: -1 | 1) {
  const { db, course } = await ownModule(id)
  await db.transaction(async tx => {
    const ids = (await tx.select({ id: modules.id }).from(modules).where(eq(modules.courseId, course.id)).orderBy(asc(modules.position), asc(modules.id))).map(m => m.id)
    const i = ids.indexOf(id), j = i + by
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    for (const [position, mid] of ids.entries()) await tx.update(modules).set({ position }).where(eq(modules.id, mid))
  })
  refresh(course.id)
}
export async function addLesson(moduleId: number, _: FormState, d: FormData) {
  return guard(async () => {
    const { db, course } = await ownModule(moduleId)
    const title = s(d, 'title')
    if (!title) throw new UserError('Dars nomini yozing.')
    const [{ p }] = await db.select({ p: max(lessons.position) }).from(lessons).where(eq(lessons.moduleId, moduleId))
    const [lesson] = await db.insert(lessons).values({ moduleId, title, position: (p ?? -1) + 1 }).returning()
    refresh(course.id)
    redirect(`/ustoz/kurslar/${course.id}/dars/${lesson.id}`)
  })
}
/** Chekkadagi dars qo'shni modulga o'tadi. */
export async function moveLesson(id: number, by: -1 | 1) {
  const { db, course } = await ownLesson(id)
  await db.transaction(async tx => {
    const mods = (await tx.select({ id: modules.id }).from(modules).where(eq(modules.courseId, course.id)).orderBy(asc(modules.position), asc(modules.id))).map(m => m.id)
    const rows = await tx.select({ id: lessons.id, moduleId: lessons.moduleId }).from(lessons).where(inArray(lessons.moduleId, mods)).orderBy(asc(lessons.position), asc(lessons.id))
    const groups = mods.map(m => rows.filter(l => l.moduleId === m).map(l => l.id))
    const g = groups.findIndex(x => x.includes(id)), i = groups[g].indexOf(id), j = i + by
    if (j >= 0 && j < groups[g].length) [groups[g][i], groups[g][j]] = [groups[g][j], groups[g][i]]
    else if (groups[g + by]) { groups[g].splice(i, 1); by < 0 ? groups[g - 1].push(id) : groups[g + 1].unshift(id) } else return
    for (const [k, ids] of groups.entries()) for (const [position, lid] of ids.entries()) await tx.update(lessons).set({ position, moduleId: mods[k] }).where(eq(lessons.id, lid))
  })
  refresh(course.id)
}
export async function deleteLesson(id: number, _: FormState) {
  return guard(async () => {
    const { db, course } = await ownLesson(id)
    await db.delete(lessons).where(eq(lessons.id, id))
    refresh(course.id)
  })
}
export type LessonDraft = { title: string; blocks: unknown; questions: unknown; passPercent: number; maxAttempts: number; freePreview: boolean }
export async function saveLesson(id: number, draft: LessonDraft): Promise<FormState> {
  return guard(async () => {
    const { db, course } = await ownLesson(id)
    const title = String(draft?.title ?? '').trim().slice(0, 200)
    if (!title) throw new UserError('Dars nomini yozing.')
    const int = (v: unknown, lo: number, hi: number, d: number) => (Number.isInteger(v) ? Math.min(hi, Math.max(lo, v as number)) : d)
    await db.update(lessons).set({
      title, blocks: cleanBlocks(draft.blocks), questions: cleanQuestions(draft.questions),
      passPercent: int(draft.passPercent, 1, 100, 70), maxAttempts: int(draft.maxAttempts, 0, 20, 0), freePreview: draft.freePreview === true,
    }).where(eq(lessons.id, id))
    refresh(course.id)
    return { ok: 'Dars saqlandi' }
  })
}

/* Maktab */
export async function saveSchool(_: FormState, d: FormData) {
  return guard(async () => {
    const { user, school } = await requireSchool()
    const db = await getDb()
    const name = s(d, 'name', 60), handle = s(d, 'handle', 40).toLowerCase()
    const card = s(d, 'card', 40).replace(/\D/g, ''), telegram = s(d, 'telegram', 80).replace(/^(https?:\/\/)?(t\.me\/)?@?/, '')
    if (name.length < 2) throw new UserError('Maktab nomini yozing.')
    if (!isHandle(handle)) throw new UserError('Manzilda 3–30 ta lotin harfi, raqam yoki chiziqcha boʻlsin. Bu manzil band boʻlishi ham mumkin.')
    if (card && card.length !== 16) throw new UserError('Karta raqami 16 ta raqamdan iborat.')
    if (telegram && !/^\w{4,32}$/.test(telegram)) throw new UserError('Telegram manzilini @nom koʻrinishida yozing.')
    const [taken] = await db.select({ id: schools.id }).from(schools).where(eq(schools.handle, handle))
    if (taken && taken.id !== school.id) throw new UserError('Bu manzil band, boshqasini tanlang.')
    const color = s(d, 'palette')
    await db.update(schools).set({
      name, handle, telegram, cardNumber: card, cardHolder: s(d, 'holder', 60).toUpperCase(), headline: s(d, 'headline', 160), about: s(d, 'about', 3000),
      palette: Object.hasOwn(PALETTES, color) ? color : school.palette, logoId: await ownImage(s(d, 'logo'), user.id),
    }).where(eq(schools.id, school.id))
    revalidatePath('/ustoz', 'layout')
  })
}

/* Admin */
export async function setApproved(schoolId: number, on: boolean, _: FormState) {
  return guard(async () => {
    const user = await requireUser('/admin')
    if (user.role !== 'admin') throw new UserError('Ruxsat yoʻq.')
    const db = await getDb()
    const [school] = await db.update(schools).set({ approved: on }).where(eq(schools.id, schoolId)).returning()
    if (school) await notify(db, school.ownerId, on ? 'Maktabingiz tasdiqlandi' : 'Maktab toʻxtatildi', on ? 'Endi kurslaringizni sotuvga chiqara olasiz.' : 'Sababini bilish uchun biz bilan bogʻlaning.', '/ustoz/kurslar')
    revalidatePath('/admin')
  })
}
