import type { Metadata } from 'next'
import { eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { CourseCard, Cover, Footer, Header } from '@/components/ui'
import { currentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { schoolCourses, studentCount } from '@/lib/queries'
import { schools } from '@/lib/schema'

const find = cache(async (handle: string) => {
  const [school] = await (await getDb()).select().from(schools).where(eq(schools.handle, handle))
  if (!school) return null
  return school.approved || (await currentUser())?.id === school.ownerId ? school : null
})

export async function generateMetadata({ params }: PageProps<'/u/[handle]'>): Promise<Metadata> {
  const s = await find((await params).handle)
  return s ? { title: s.name, description: s.headline || undefined } : {}
}

export default async function SchoolPage({ params }: PageProps<'/u/[handle]'>) {
  const s = await find((await params).handle)
  if (!s) notFound()
  const [courses, students] = await Promise.all([schoolCourses(s.id), studentCount(s.id)])
  return <>
    <Header />
    <div className="cloth school-band weave"><Cover seed={s.name} palette={s.palette} /></div>
    <main className="page">
      {!s.approved && <p className="note warn" style={{ marginTop: 20 }}>Maktab hali tasdiqlanmagan. Bu sahifani hozircha faqat siz koʻrasiz.</p>}
      <div className="school-head">
        {s.logoId && <div className="logo" style={{ width: 96, height: 96 }}><Cover fileId={s.logoId} seed={s.name} palette={s.palette} alt="" /></div>}
        <h1>{s.name}</h1>
        {s.headline && <p className="lead">{s.headline}</p>}
        <div className="row mute" style={{ gap: '6px 24px' }}>
          <span>{courses.length} ta kurs</span>
          {students > 0 && <span>{students} ta oʻquvchi</span>}
          {s.telegram && <a href={`https://t.me/${s.telegram}`} target="_blank" rel="noopener">Telegram: @{s.telegram}</a>}
        </div>
      </div>
      <section className="stack loose" style={{ marginTop: 'clamp(40px, 6vw, 72px)' }}>
        {courses.length ? <div className="courses">{courses.map(c => <CourseCard key={c.id} c={c} showSchool={false} />)}</div>
          : <div className="empty"><p>Bu maktabda hali sotuvdagi kurs yoʻq.</p></div>}
      </section>
      {s.about && <section className="split sec"><h2>Maktab haqida</h2><p className="prose lead">{s.about}</p></section>}
    </main>
    <Footer />
  </>
}
