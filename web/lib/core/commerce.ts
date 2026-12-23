import { and, asc, count, eq, isNull, ne, sql } from 'drizzle-orm'
import type { Db } from '../db.ts'
import { UserError } from '../errors.ts'
import { som } from '../format.ts'
import { courses, enrollments, files, notifications, orders, schools, tariffs, type User } from '../schema.ts'

type Tx = Pick<Db, 'select' | 'insert' | 'update' | 'delete'>

export const notify = (db: Tx, userId: number, title: string, body: string, href: string) =>
  db.insert(notifications).values({ userId, title, body: body.slice(0, 300), href })

export const enroll = (db: Tx, courseId: number, studentId: number) =>
  db.insert(enrollments).values({ courseId, studentId }).onConflictDoNothing()

export async function placeOrder(
  db: Db, student: User, input: { courseId: number; tariffId: number; receiptId: string | null },
): Promise<'enrolled' | 'pending'> {
  return db.transaction(async tx => {
    // Kurs qatori qulflanadi: oxirgi o'ringa ikki kishi bir vaqtda yozilib qolmaydi
    const [course] = await tx.select().from(courses).where(eq(courses.id, input.courseId)).for('update')
    if (!course || course.status !== 'published') throw new UserError('Bu kurs hozir sotuvda emas.')
    const [school] = await tx.select().from(schools).where(eq(schools.id, course.schoolId))
    if (!school.approved) throw new UserError('Bu kurs hozir sotuvda emas.')
    if (school.ownerId === student.id) throw new UserError('Bu sizning kursingiz, uni sotib olish shart emas.')
    const mine = and(eq(enrollments.courseId, course.id), eq(enrollments.studentId, student.id))
    if ((await tx.select().from(enrollments).where(mine)).length) throw new UserError('Bu kurs sizda allaqachon bor.')
    await assertSeat(tx, course.id, course.seatLimit)

    const [tariff] = await tx.select().from(tariffs)
      .where(and(eq(tariffs.id, input.tariffId), eq(tariffs.courseId, course.id)))
    if (!tariff) throw new UserError('Tarifni tanlang.')
    if (tariff.price === 0) {
      await enroll(tx, course.id, student.id)
      return 'enrolled'
    }
    if (!school.cardNumber) throw new UserError('Ustoz hali toʻlov kartasini kiritmagan.')

    const [receipt] = input.receiptId
      ? await tx.select().from(files).where(and(
        eq(files.id, input.receiptId), eq(files.ownerId, student.id), eq(files.access, 'receipt'), isNull(files.courseId)))
      : []
    if (!receipt) throw new UserError('Toʻlov chekini yuklang.')

    const inserted = await tx.insert(orders).values({
      courseId: course.id, studentId: student.id, tariffName: tariff.name, amount: tariff.price, receiptId: receipt.id,
    }).onConflictDoNothing().returning()
    if (!inserted.length) throw new UserError('Chekingiz allaqachon tekshirilmoqda.')
    // Chek kursga bog'lanadi: uni endi shu kurs ustozi ko'ra oladi va qayta ishlatib bo'lmaydi
    await tx.update(files).set({ courseId: course.id }).where(eq(files.id, receipt.id))
    await notify(tx, school.ownerId, 'Yangi chek', `${student.name} · ${course.title} · ${som(tariff.price)}`, '/ustoz')
    return 'pending'
  })
}

async function assertSeat(tx: Tx, courseId: number, limit: number | null) {
  if (!limit) return
  const [{ n }] = await tx.select({ n: count() }).from(enrollments).where(eq(enrollments.courseId, courseId))
  if (n >= limit) throw new UserError('Kursda boʻsh oʻrin qolmagan.')
}

export async function reviewOrder(db: Db, teacherId: number, orderId: number, approve: boolean, reason = '') {
  await db.transaction(async tx => {
    const [row] = await tx.select({ order: orders, course: courses }).from(orders)
      .innerJoin(courses, eq(courses.id, orders.courseId))
      .innerJoin(schools, eq(schools.id, courses.schoolId))
      .where(and(eq(orders.id, orderId), eq(schools.ownerId, teacherId))).for('update', { of: orders })
    if (!row) throw new UserError('Chek topilmadi.')
    if (row.order.status !== 'pending') throw new UserError('Bu chek allaqachon koʻrib chiqilgan.')
    if (!approve && !reason.trim()) throw new UserError('Rad etish sababini yozing, oʻquvchi uni koʻradi.')
    await tx.update(orders).set({
      status: approve ? 'approved' : 'rejected', rejectReason: approve ? '' : reason.trim().slice(0, 200), reviewedAt: new Date(),
    }).where(eq(orders.id, orderId))
    if (approve) await enroll(tx, row.course.id, row.order.studentId)
    await notify(tx, row.order.studentId, approve ? 'Kurs ochildi' : 'Chek rad etildi',
      approve ? row.course.title : `${row.course.title}: ${reason.trim()}`,
      approve ? `/oqish/${row.course.slug}` : `/k/${row.course.slug}/olish`)
  })
}

export type TariffInput = { id?: number; name: string; price: number; oldPrice: number | null; description: string }

export function cleanTariffs(input: unknown): TariffInput[] {
  if (!Array.isArray(input) || !input.length || input.length > 4) throw new UserError('1 tadan 4 tagacha tarif kiriting.')
  return input.map((t, i) => {
    const name = String(t?.name ?? '').trim().slice(0, 40)
    const price = Number(t?.price)
    const oldPrice = t?.oldPrice ? Number(t.oldPrice) : null
    if (!name) throw new UserError(`${i + 1}-tarif nomini yozing.`)
    if (!Number.isInteger(price) || price < 0 || price > 1_000_000_000 || (price > 0 && price < 1000))
      throw new UserError(`"${name}" narxi 0 (bepul) yoki kamida 1 000 soʻm boʻlsin.`)
    if (oldPrice !== null && (!Number.isInteger(oldPrice) || oldPrice <= price || oldPrice > 1_000_000_000))
      throw new UserError(`"${name}" tarifida eski narx yangisidan katta boʻlishi kerak.`)
    return { id: Number.isInteger(t?.id) ? t.id : undefined, name, price, oldPrice, description: String(t?.description ?? '').trim().slice(0, 300) }
  })
}

export async function saveTariffs(db: Db, courseId: number, rows: TariffInput[]) {
  await db.transaction(async tx => {
    const existing = await tx.select().from(tariffs).where(eq(tariffs.courseId, courseId)).orderBy(asc(tariffs.id))
    const known = new Set(existing.map(t => t.id))
    const keep = new Set(rows.map(r => r.id).filter(id => id && known.has(id)))
    for (const t of existing) if (!keep.has(t.id)) await tx.delete(tariffs).where(eq(tariffs.id, t.id))
    for (const { id, ...row } of rows) {
      if (id && keep.delete(id)) await tx.update(tariffs).set(row).where(eq(tariffs.id, id))
      else await tx.insert(tariffs).values({ ...row, courseId })
    }
  })
}

/** Ustoz sahifasidagi raqamlar: faqat tasdiqlangan to'lovlar. */
export async function revenue(db: Db, schoolId: number, monthStart: Date) {
  const [r] = await db.select({
    total: sql<number>`coalesce(sum(${orders.amount}), 0)::float8`,
    month: sql<number>`coalesce(sum(${orders.amount}) filter (where ${orders.reviewedAt} >= ${monthStart.toISOString()}::timestamptz), 0)::float8`,
    sales: count(),
  }).from(orders).innerJoin(courses, eq(courses.id, orders.courseId))
    .where(and(eq(courses.schoolId, schoolId), eq(orders.status, 'approved')))
  return r
}

export async function slugTaken(db: Db, slug: string, exceptId = 0) {
  return (await db.select({ id: courses.id }).from(courses).where(and(eq(courses.slug, slug), ne(courses.id, exceptId)))).length > 0
}
