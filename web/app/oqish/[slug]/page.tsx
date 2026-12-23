import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Header } from '@/components/ui'
import { requireUser } from '@/lib/auth'
import { outline } from '@/lib/core/learning'
import { getDb } from '@/lib/db'
import { courseBySlug, enrollmentOf } from '@/lib/queries'
import { progress } from '@/lib/schema'

/** To'xtagan joydan davom ettiradi. */
export default async function Continue({ params }: PageProps<'/oqish/[slug]'>) {
  const { slug } = await params
  const user = await requireUser(`/oqish/${slug}`)
  const row = await courseBySlug(slug)
  if (!row) notFound()
  const mine = await enrollmentOf(user.id, row.course.id)
  if (!mine && row.school.ownerId !== user.id) redirect(`/k/${slug}`)
  const db = await getDb()
  const all = (await outline(db, row.course.id)).flatMap(m => m.lessons)
  const done = new Set(mine ? (await db.select().from(progress).where(eq(progress.enrollmentId, mine.id))).map(p => p.lessonId) : [])
  const next = all.find(l => !done.has(l.id)) ?? all[0]
  if (next) redirect(`/oqish/${slug}/${next.id}`)
  return <><Header /><main className="page" style={{ paddingTop: 56 }}><div className="stack"><h1>{row.course.title}</h1>
    <p className="lead mute">Ustoz hali dars joylamagan. Darslar qoʻshilganda shu yerda ochiladi.</p><div><Link className="btn line" href="/oqish">Oʻqishimga qaytish</Link></div></div></main></>
}
