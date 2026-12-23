import { and, asc, count, eq, gt, isNull, ne, or, sql } from 'drizzle-orm'
import type { Db } from '../db.ts'
import { UserError } from '../errors.ts'
import { som } from '../format.ts'
import { courses, enrollments, files, members, orders, promos, schools, tariffs, type Promo, type User } from '../schema.ts'
import { notify, notifyStaff, type Tx } from './notify.ts'
import { enroll, isActive } from './people.ts'

export async function placeOrder(
  db: Db, student: User, input: { courseId: number; tariffId: number; receiptId: string | null; promo?: string; source?: string },
): Promise<'enrolled' | 'pending'> {
  return db.transaction(async tx => {
    // Kurs qatori qulflanadi: oxirgi o'ringa ikki kishi bir vaqtda yozilib qolmaydi
    const [course] = await tx.select().from(courses).where(eq(courses.id, input.courseId)).for('update')
    if (!course || course.status !== 'published') throw new UserError('Bu kurs hozir sotuvda emas.')
    const [school] = await tx.select().from(schools).where(eq(schools.id, course.schoolId))
    if (!school.approved) throw new UserError('Bu kurs hozir sotuvda emas.')
    const [staff] = await tx.select().from(members).where(and(eq(members.schoolId, school.id), eq(members.userId, student.id)))
    if (school.ownerId === student.id || staff) throw new UserError('Bu sizning maktabingiz kursi, uni sotib olish shart emas.')
    const [mine] = await tx.select().from(enrollments).where(and(eq(enrollments.courseId, course.id), eq(enrollments.studentId, student.id)))
    if (mine && isActive(mine)) throw new UserError('Bu kurs sizda allaqachon bor.')
    await assertSeat(tx, course.id, course.seatLimit)

    const [tariff] = await tx.select().from(tariffs)
      .where(and(eq(tariffs.id, input.tariffId), eq(tariffs.courseId, course.id)))
    if (!tariff) throw new UserError('Tarifni tanlang.')
    if (tariff.price === 0) {
      if (mine) throw new UserError('Kursga kirish muddatingiz tugagan. Davom etish uchun ustozga yozing.')
      await enroll(tx, course.id, student.id, { source: 'free', accessDays: tariff.accessDays })
      return 'enrolled'
    }
    if (!school.cardNumber) throw new UserError('Ustoz hali toʻlov kartasini kiritmagan.')
    const promo = input.promo?.trim() ? await findPromo(tx, school.id, course.id, input.promo, true) : null
    const amount = discounted(tariff.price, promo)

    const [receipt] = input.receiptId
      ? await tx.select().from(files).where(and(
        eq(files.id, input.receiptId), eq(files.ownerId, student.id), eq(files.access, 'receipt'), isNull(files.courseId)))
      : []
    if (!receipt) throw new UserError('Toʻlov chekini yuklang.')

    const inserted = await tx.insert(orders).values({
      courseId: course.id, studentId: student.id, tariffName: tariff.name, amount, discount: tariff.price - amount,
      promoId: promo?.id, accessDays: tariff.accessDays, source: cleanSource(input.source), receiptId: receipt.id,
    }).onConflictDoNothing().returning()
    if (!inserted.length) throw new UserError('Chekingiz allaqachon tekshirilmoqda.')
    // Chek kursga bog'lanadi: uni endi shu maktab ko'ra oladi va qayta ishlatib bo'lmaydi
    await tx.update(files).set({ courseId: course.id }).where(eq(files.id, receipt.id))
    await notifyStaff(tx, school.id, 'sales', 'Yangi chek', `${student.name} · ${course.title} · ${som(amount)}`, '/ustoz/tekshirish')
    return 'pending'
  })
}

export const cleanSource = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24)

async function assertSeat(tx: Tx, courseId: number, limit: number | null) {
  if (!limit) return
  const [{ n }] = await tx.select({ n: count() }).from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), or(isNull(enrollments.expiresAt), gt(enrollments.expiresAt, new Date()))))
  if (n >= limit) throw new UserError('Kursda boʻsh oʻrin qolmagan.')
}

export async function reviewOrder(db: Db, schoolId: number, orderId: number, approve: boolean, reason = '') {
  await db.transaction(async tx => {
    const [row] = await tx.select({ order: orders, course: courses }).from(orders)
      .innerJoin(courses, eq(courses.id, orders.courseId))
      .where(and(eq(orders.id, orderId), eq(courses.schoolId, schoolId))).for('update', { of: orders })
    if (!row) throw new UserError('Chek topilmadi.')
    if (row.order.status !== 'pending') throw new UserError('Bu chek allaqachon koʻrib chiqilgan.')
    if (!approve && !reason.trim()) throw new UserError('Rad etish sababini yozing, oʻquvchi uni koʻradi.')
    await tx.update(orders).set({
      status: approve ? 'approved' : 'rejected', rejectReason: approve ? '' : reason.trim().slice(0, 200), reviewedAt: new Date(),
    }).where(eq(orders.id, orderId))
    if (approve) await enroll(tx, row.course.id, row.order.studentId, { source: 'order', accessDays: row.order.accessDays })
    await notify(tx, row.order.studentId, approve ? 'Kurs ochildi' : 'Chek rad etildi',
      approve ? row.course.title : `${row.course.title}: ${reason.trim()}`,
      approve ? `/oqish/${row.course.slug}` : `/k/${row.course.slug}/olish`)
  })
}

/* Promokodlar */

export const promoCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)
export const discounted = (price: number, promo: Pick<Promo, 'percent'> | null) =>
  promo ? Math.max(1000, Math.round((price * (100 - promo.percent)) / 100 / 100) * 100) : price

/** Ishlatilgan soni rad etilmagan to'lovlardan hisoblanadi, alohida hisoblagich yo'q. */
export const promoUses = sql<number>`(select count(*) from ${orders} where ${orders.promoId} = ${promos.id} and ${orders.status} <> 'rejected')::int`

export async function findPromo(db: Tx, schoolId: number, courseId: number, code: string, lock = false) {
  const query = db.select().from(promos).where(and(eq(promos.schoolId, schoolId), eq(promos.code, promoCode(code))))
  const [promo] = await (lock ? query.for('update') : query)
  if (!promo || !promo.active || (promo.courseId && promo.courseId !== courseId)) throw new UserError('Bunday promokod yoʻq.')
  if (promo.expiresAt && promo.expiresAt <= new Date()) throw new UserError('Promokod muddati tugagan.')
  if (promo.maxUses) {
    const [{ n }] = await db.select({ n: promoUses }).from(promos).where(eq(promos.id, promo.id))
    if (n >= promo.maxUses) throw new UserError('Promokod ishlatib boʻlingan.')
  }
  return promo
}

export async function createPromo(db: Db, schoolId: number, v: { code: string; percent: number; courseId: number | null; maxUses: number | null; expiresAt: Date | null }) {
  const code = promoCode(v.code)
  if (code.length < 3) throw new UserError('Kod kamida 3 ta lotin harfi yoki raqamdan iborat boʻlsin.')
  if (!Number.isInteger(v.percent) || v.percent < 1 || v.percent > 95) throw new UserError('Chegirma 1 dan 95 foizgacha boʻladi.')
  if (v.maxUses !== null && (!Number.isInteger(v.maxUses) || v.maxUses < 1 || v.maxUses > 100_000)) throw new UserError('Necha marta ishlatilishini butun son bilan yozing.')
  if (v.expiresAt && !(v.expiresAt > new Date())) throw new UserError('Tugash sanasi kelajakda boʻlsin.')
  if (v.courseId && !(await db.select({ id: courses.id }).from(courses).where(and(eq(courses.id, v.courseId), eq(courses.schoolId, schoolId)))).length)
    throw new UserError('Kurs topilmadi.')
  const [row] = await db.insert(promos).values({ ...v, code, schoolId }).onConflictDoNothing().returning()
  if (!row) throw new UserError('Bu kod sizda bor, boshqasini yozing.')
}

/* Tariflar */

export type TariffInput = { id?: number; name: string; price: number; oldPrice: number | null; accessDays?: number | null; description: string }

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
    return { id: Number.isInteger(t?.id) ? t.id : undefined, name, price, oldPrice, accessDays: cleanDays(t?.accessDays), description: String(t?.description ?? '').trim().slice(0, 300) }
  })
}
export function cleanDays(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  if (!Number.isInteger(n) || n < 1 || n > 3650) throw new UserError('Kirish muddati 1 kundan 3650 kungacha boʻladi.')
  return n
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

export async function slugTaken(db: Tx, slug: string, exceptId = 0) {
  return (await db.select({ id: courses.id }).from(courses).where(and(eq(courses.slug, slug), ne(courses.id, exceptId)))).length > 0
}
