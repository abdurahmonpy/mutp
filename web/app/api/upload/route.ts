import { and, eq } from 'drizzle-orm'
import { currentUser, mySchool } from '@/lib/auth'
import { limit } from '@/lib/core/account'
import { getDb } from '@/lib/db'
import { UserError } from '@/lib/errors'
import { checkType, saveFile } from '@/lib/files'
import { courses, files } from '@/lib/schema'

const fail = (error: string, status = 400) => Response.json({ error }, { status })

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== (req.headers.get('x-forwarded-host') ?? req.headers.get('host')))
    return fail('Soʻrov rad etildi.', 403)
  const user = await currentUser()
  if (!user) return fail('Avval hisobingizga kiring.', 401)
  const q = new URL(req.url).searchParams
  const access = q.get('access')
  const name = (q.get('name') ?? '').slice(0, 150)
  if ((access !== 'public' && access !== 'course' && access !== 'receipt') || !req.body) return fail('Soʻrov notoʻgʻri.')

  const db = await getDb()
  let courseId: number | null = null
  if (access !== 'receipt') {
    const school = await mySchool()
    if (!school) return fail('Ruxsat yoʻq.', 403)
    if (access === 'course') {
      const [course] = await db.select({ id: courses.id }).from(courses)
        .where(and(eq(courses.id, Number(q.get('course')) || 0), eq(courses.schoolId, school.id)))
      if (!course) return fail('Kurs topilmadi.', 404)
      courseId = course.id
    }
  }
  try {
    await limit(db, `upload:${user.id}`, access === 'receipt' ? 20 : 300, 60)
    const { mime, max } = checkType(name, access)
    const id = crypto.randomUUID()
    const size = await saveFile(id, req.body, mime, max)
    await db.insert(files).values({ id, ownerId: user.id, access, courseId, name, mime, size })
    return Response.json({ id, url: `/f/${id}`, name })
  } catch (e) {
    if (e instanceof UserError) return fail(e.message)
    throw e
  }
}
