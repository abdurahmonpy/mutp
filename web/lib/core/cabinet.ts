import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import type { Db } from '../db.ts'
import { UserError } from '../errors.ts'
import { attempts, courses, enrollments, groups, lessons, modules, notes, progress, schools, users, type User } from '../schema.ts'
import { lockedLessons, openDates, openLesson, outline } from './learning.ts'
import { DAY, isActive } from './people.ts'
import { isoDay } from './stats.ts'

/* Kunlar hammasi Toshkent bo'yicha YYYY-MM-DD */
export const shift = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY).toISOString().slice(0, 10)
/** Shu haftaning dushanbasidan yakshanbasigacha. */
export function weekOf(day: string) {
  const monday = shift(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => shift(monday, i))
}
/** Ketma-ket o'qilgan kunlar. Bugun hali o'qilmagan bo'lsa, kechagi zanjir uzilmagan hisoblanadi. */
export function streakOf(days: ReadonlySet<string>, today: string) {
  let at = days.has(today) ? today : shift(today, -1), n = 0
  while (days.has(at)) { n++; at = shift(at, -1) }
  return n
}

export type TaskState = 'todo' | 'retry' | 'waiting' | 'failed' | 'done'
export type Task = { courseId: number; slug: string; course: string; lessonId: number; title: string; state: TaskState; score: number | null; comment: string; left: number | null }

/** O'quvchi kabineti uchun hammasi bitta joydan: kurslar, keyingi darslar, topshiriqlar, sanalar va faollik. */
export async function overview(db: Db, user: User, now = new Date()) {
  const rows = await db.select({ e: enrollments, course: courses, school: schools, group: groups }).from(enrollments).innerJoin(courses, eq(courses.id, enrollments.courseId))
    .innerJoin(schools, eq(schools.id, courses.schoolId)).leftJoin(groups, eq(groups.id, enrollments.groupId)).where(eq(enrollments.studentId, user.id))
    .orderBy(sql`${enrollments.lastSeenAt} desc nulls last`, desc(enrollments.id))
  const ids = rows.map(r => r.e.id)
  const [done, tries, plans] = await Promise.all([
    ids.length ? db.select().from(progress).where(inArray(progress.enrollmentId, ids)) : [],
    ids.length ? db.select({ a: attempts, lesson: lessons.title, homework: sql<boolean>`not exists (select 1 from jsonb_array_elements(${lessons.questions}) q where q->>'kind' not in ('long', 'file'))` }).from(attempts).innerJoin(lessons, eq(lessons.id, attempts.lessonId)).where(inArray(attempts.enrollmentId, ids)).orderBy(desc(attempts.id)) : [],
    Promise.all(rows.map(r => outline(db, r.course.id))),
  ])
  const quizIds = plans.flat().flatMap(m => m.lessons).filter(l => l.quiz).map(l => l.id)
  const limits = new Map((quizIds.length ? await db.select({ id: lessons.id, max: lessons.maxAttempts }).from(lessons).where(inArray(lessons.id, quizIds)) : []).map(l => [l.id, l.max]))

  const tasks: Task[] = []
  const mine = rows.map(({ e, course, school, group }, i) => {
    const plan = plans[i], all = plan.flatMap(m => m.lessons)
    const finished = new Set(done.filter(p => p.enrollmentId === e.id).map(p => p.lessonId))
    const dates = openDates(plan, group?.startsAt ?? e.createdAt, now), locked = lockedLessons(plan, finished, course.sequential)
    for (const id of dates.keys()) if (!finished.has(id)) locked.add(id)
    const active = isActive(e)
    const next = all.find(l => !finished.has(l.id) && !locked.has(l.id)) ?? all.find(l => !finished.has(l.id)) ?? null
    if (active) for (const l of all) {
      if (!l.quiz || (locked.has(l.id) && !finished.has(l.id))) continue
      const own = tries.filter(t => t.a.enrollmentId === e.id && t.a.lessonId === l.id).map(t => t.a), graded = own.filter(a => !a.pending), max = limits.get(l.id) ?? 0
      tasks.push({
        courseId: course.id, slug: course.slug, course: course.title, lessonId: l.id, title: l.title, comment: graded[0]?.comment ?? '', left: max ? Math.max(0, max - own.length) : null,
        score: graded.length ? Math.round(Math.max(...graded.map(a => a.score))) : null,
        state: finished.has(l.id) ? 'done' : own.some(a => a.pending) ? 'waiting' : !own.length ? 'todo' : max && own.length >= max ? 'failed' : 'retry',
      })
    }
    const count = all.filter(l => finished.has(l.id)).length
    return {
      e, course, school, group, plan, finished, locked, dates, active, next: next && { id: next.id, title: next.title, at: dates.get(next.id) ?? null },
      total: all.length, done: count, percent: all.length ? Math.round((count / all.length) * 100) : 0,
    }
  })

  const activity = new Map<string, number>()
  for (const at of [...done.map(p => p.createdAt), ...tries.map(t => t.a.createdAt)]) { const d = isoDay(at); activity.set(d, (activity.get(d) ?? 0) + 1) }
  const today = isoDay(now), week = weekOf(today).map(day => ({ day, on: activity.has(day) }))
  const byEnrollment = new Map(mine.map(m => [m.e.id, m]))
  const results = tries.map(({ a, lesson, homework }) => { const m = byEnrollment.get(a.enrollmentId)!; return { id: a.id, at: a.createdAt, lesson, lessonId: a.lessonId, course: m.course.title, courseId: m.course.id, slug: m.course.slug, score: Math.round(a.score), pending: a.pending, passed: m.finished.has(a.lessonId), comment: a.comment, homework } })
  const events = mine.filter(m => m.active).flatMap(m => [
    ...(m.group && m.group.startsAt > now ? [{ at: m.group.startsAt, kind: 'start' as const, title: `“${m.group.name}” boshlanadi`, course: m.course.title, href: `/kabinet/kurslar/${m.course.slug}` }] : []),
    ...m.plan.flatMap(x => x.lessons).filter(l => m.dates.has(l.id) && !m.finished.has(l.id)).map(l => ({ at: m.dates.get(l.id)!, kind: 'lesson' as const, title: l.title, course: m.course.title, href: `/kabinet/kurslar/${m.course.slug}` })),
    ...(m.e.expiresAt ? [{ at: m.e.expiresAt, kind: 'end' as const, title: 'Kirish muddati tugaydi', course: m.course.title, href: `/k/${m.course.slug}/olish` }] : []),
  ]).sort((a, b) => +a.at - +b.at)
  const rank: Record<TaskState, number> = { retry: 0, todo: 1, waiting: 2, failed: 3, done: 4 }
  tasks.sort((a, b) => rank[a.state] - rank[b.state])
  return { courses: mine, tasks, results, events, activity, today, week, streak: streakOf(new Set(activity.keys()), today), current: mine.find(m => m.active && m.percent < 100 && m.next && !m.next.at) ?? mine.find(m => m.active && m.percent < 100) ?? null }
}
export type Overview = Awaited<ReturnType<typeof overview>>
export type MyCourse = Overview['courses'][number]

/* Konspekt */

export async function saveNote(db: Db, user: User, lessonId: number, raw: string) {
  const open = await openLesson(db, user, lessonId)
  if (!open?.enrollment || !open.allowed) throw new UserError('Konspekt yozish uchun kurs ochiq boʻlishi kerak.')
  const text = String(raw).slice(0, 20_000), key = and(eq(notes.enrollmentId, open.enrollment.id), eq(notes.lessonId, lessonId))
  if (!text.trim()) { await db.delete(notes).where(key); return }
  await db.insert(notes).values({ enrollmentId: open.enrollment.id, lessonId, text }).onConflictDoUpdate({ target: [notes.enrollmentId, notes.lessonId], set: { text, updatedAt: new Date() } })
}
const like = (q: string) => `%${q.replace(/[\\%_]/g, '\\$&')}%`
export const myNotes = (db: Db, userId: number, q = '') =>
  db.select({ text: notes.text, at: notes.updatedAt, lessonId: lessons.id, lesson: lessons.title, course: courses.title, courseId: courses.id, slug: courses.slug }).from(notes)
    .innerJoin(enrollments, eq(enrollments.id, notes.enrollmentId)).innerJoin(lessons, eq(lessons.id, notes.lessonId)).innerJoin(courses, eq(courses.id, enrollments.courseId))
    .where(and(eq(enrollments.studentId, userId), q ? or(ilike(notes.text, like(q)), ilike(lessons.title, like(q))) : undefined)).orderBy(desc(notes.updatedAt)).limit(300)

/** Faqat o'zi yozilgan kurslarning darslari. */
export const findLessons = (db: Db, userId: number, q: string) =>
  db.select({ id: lessons.id, title: lessons.title, course: courses.title, slug: courses.slug }).from(lessons).innerJoin(modules, eq(modules.id, lessons.moduleId)).innerJoin(courses, eq(courses.id, modules.courseId))
    .innerJoin(enrollments, and(eq(enrollments.courseId, courses.id), eq(enrollments.studentId, userId))).where(or(ilike(lessons.title, like(q)), ilike(courses.title, like(q)))).limit(8)

export async function setGoal(db: Db, userId: number, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 7) throw new UserError('Haftasiga 1 dan 7 kungacha tanlang.')
  await db.update(users).set({ weeklyGoal: days }).where(eq(users.id, userId))
}
