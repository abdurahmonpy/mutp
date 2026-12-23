import type { Metadata } from 'next'
import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PrintButton } from '@/components/form'
import { Cover, Footer, Header } from '@/components/ui'
import { getDb } from '@/lib/db'
import { dayYear } from '@/lib/format'
import { courses, enrollments, schools, users } from '@/lib/schema'

export const metadata: Metadata = { title: 'Sertifikat', robots: 'noindex' }

export default async function Certificate({ params }: PageProps<'/sertifikat/[code]'>) {
  const { code } = await params
  const [r] = await (await getDb()).select({ name: users.name, course: courses.title, school: schools, at: enrollments.completedAt, slug: courses.slug }).from(enrollments)
    .innerJoin(users, eq(users.id, enrollments.studentId)).innerJoin(courses, eq(courses.id, enrollments.courseId))
    .innerJoin(schools, eq(schools.id, courses.schoolId)).where(eq(enrollments.certificateCode, code.toUpperCase()))
  if (!r?.at) notFound()
  return <>
    <Header />
    <main className="page">
      <article className="cert">
        <div className="cloth"><Cover seed={r.school.name} palette={r.school.palette} /></div>
        <div>
          <p className="lead">{r.school.name} sertifikati</p>
          <div className="stack"><h1>{r.name}</h1><p className="lead">“{r.course}” kursini toʻliq oʻtib, barcha testlarini topshirdi.</p></div>
          <div className="row between"><span>{dayYear(r.at)}</span><span className="num mute">№ {code.toUpperCase()}</span></div>
        </div>
      </article>
      <div className="row noprint" style={{ justifyContent: 'center' }}><PrintButton /><Link className="btn line" href={`/k/${r.slug}`}>Kurs sahifasi</Link></div>
      <p className="mute small noprint" style={{ textAlign: 'center', marginTop: 16 }}>Bu havola orqali sertifikat haqiqiyligini istalgan kishi tekshira oladi.</p>
    </main>
    <Footer />
  </>
}
