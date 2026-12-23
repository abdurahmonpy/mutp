import 'server-only'
import { and, count, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm'
import { cache } from 'react'
import type { CourseCardData } from '@/components/ui'
import { getDb } from './db.ts'
import { courses, enrollments, lessons, modules, notifications, orders, attempts, progress, schools, tariffs, users } from './schema.ts'

const price = sql<number | null>`(select min(${tariffs.price}) from ${tariffs} where ${tariffs.courseId} = ${courses.id})`
const tariffCount = sql<number>`(select count(*) from ${tariffs} where ${tariffs.courseId} = ${courses.id})::int`
const lessonCount = sql<number>`(select count(*) from ${lessons} join ${modules} on ${modules.id} = ${lessons.moduleId} where ${modules.courseId} = ${courses.id})::int`
const cardFields = {
  id: courses.id, slug: courses.slug, title: courses.title, coverId: courses.coverId, category: courses.category, status: courses.status,
  school: schools.name, palette: schools.palette, price, tariffs: tariffCount, lessons: lessonCount,
}
type Row = { price: number | null; tariffs: number }
const card = <T extends Row>(r: T) => ({ ...r, hasMore: r.tariffs > 1 })

const listed = and(eq(courses.status, 'published'), eq(courses.unlisted, false), eq(schools.approved, true))

export async function catalog({ q, category, limit = 60 }: { q?: string; category?: string; limit?: number }) {
  const like = q ? `%${q.replace(/[\\%_]/g, '\\$&')}%` : null
  const rows = await (await getDb()).select(cardFields).from(courses).innerJoin(schools, eq(schools.id, courses.schoolId))
    .where(and(listed, category ? eq(courses.category, category) : undefined,
      like ? or(ilike(courses.title, like), ilike(courses.summary, like), ilike(schools.name, like)) : undefined))
    .orderBy(desc(courses.id)).limit(limit)
  return rows.map(card) satisfies CourseCardData[]
}
export async function categories() {
  const rows = await (await getDb()).select({ name: courses.category, n: count() }).from(courses)
    .innerJoin(schools, eq(schools.id, courses.schoolId)).where(and(listed, sql`${courses.category} <> ''`)).groupBy(courses.category).orderBy(desc(count()))
  return rows.map(r => r.name)
}
export async function schoolCourses(schoolId: number, all = false) {
  const rows = await (await getDb()).select({
    ...cardFields, students: sql<number>`(select count(*) from ${enrollments} where ${enrollments.courseId} = ${courses.id})::int`,
  }).from(courses).innerJoin(schools, eq(schools.id, courses.schoolId))
    .where(and(eq(courses.schoolId, schoolId), all ? undefined : and(eq(courses.status, 'published'), eq(courses.unlisted, false))))
    .orderBy(desc(courses.id))
  return rows.map(card)
}
export const courseBySlug = cache(async (slug: string) => {
  const [row] = await (await getDb()).select({ course: courses, school: schools, owner: users.name }).from(courses)
    .innerJoin(schools, eq(schools.id, courses.schoolId)).innerJoin(users, eq(users.id, schools.ownerId)).where(eq(courses.slug, slug))
  return row ?? null
})
export const courseTariffs = async (courseId: number) =>
  (await getDb()).select().from(tariffs).where(eq(tariffs.courseId, courseId)).orderBy(tariffs.price, tariffs.id)

export const enrollmentOf = async (userId: number, courseId: number) =>
  (await (await getDb()).select().from(enrollments).where(and(eq(enrollments.studentId, userId), eq(enrollments.courseId, courseId))))[0] ?? null

const doneCount = sql<number>`(select count(*) from ${progress} where ${progress.enrollmentId} = ${enrollments.id})::int`

export const myCourses = async (userId: number) =>
  (await getDb()).select({ ...cardFields, done: doneCount, certificate: enrollments.certificateCode }).from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId)).innerJoin(schools, eq(schools.id, courses.schoolId))
    .where(eq(enrollments.studentId, userId)).orderBy(desc(enrollments.id))

export const myOrders = async (userId: number) =>
  (await getDb()).select({ order: orders, title: courses.title, slug: courses.slug }).from(orders)
    .innerJoin(courses, eq(courses.id, orders.courseId)).where(eq(orders.studentId, userId)).orderBy(desc(orders.id)).limit(20)

export const schoolOrders = async (schoolId: number, status: ('pending' | 'approved' | 'rejected')[]) =>
  (await getDb()).select({ order: orders, title: courses.title, student: users.name, phone: users.phone }).from(orders)
    .innerJoin(courses, eq(courses.id, orders.courseId)).innerJoin(users, eq(users.id, orders.studentId))
    .where(and(eq(courses.schoolId, schoolId), inArray(orders.status, status))).orderBy(desc(orders.id)).limit(200)

export const schoolStudents = async (schoolId: number) =>
  (await getDb()).select({
    id: enrollments.id, name: users.name, phone: users.phone, title: courses.title, createdAt: enrollments.createdAt, done: doneCount, lessons: lessonCount,
  }).from(enrollments).innerJoin(users, eq(users.id, enrollments.studentId)).innerJoin(courses, eq(courses.id, enrollments.courseId))
    .where(eq(courses.schoolId, schoolId)).orderBy(desc(enrollments.id)).limit(500)

export const studentCount = async (schoolId: number) =>
  (await (await getDb()).select({ n: sql<number>`count(distinct ${enrollments.studentId})::int` }).from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId)).where(eq(courses.schoolId, schoolId)))[0].n

/** Ustoz javob berishi kerak bo'lgan ishlar soni: cheklar va batafsil javoblar. */
export const queueSize = cache(async (schoolId: number) => {
  const db = await getDb()
  const [[a], [b]] = await Promise.all([
    db.select({ n: count() }).from(orders).innerJoin(courses, eq(courses.id, orders.courseId))
      .where(and(eq(courses.schoolId, schoolId), eq(orders.status, 'pending'))),
    db.select({ n: count() }).from(attempts).innerJoin(lessons, eq(lessons.id, attempts.lessonId)).innerJoin(modules, eq(modules.id, lessons.moduleId))
      .innerJoin(courses, eq(courses.id, modules.courseId)).where(and(eq(courses.schoolId, schoolId), eq(attempts.pending, true))),
  ])
  return a.n + b.n
})

export const unread = async (userId: number) =>
  (await getDb()).select().from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .orderBy(desc(notifications.id)).limit(10)
