import type { Metadata } from 'next'
import Link from 'next/link'
import { and, eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { addLesson, addModule, deleteCourse, deleteLesson, deleteModule, publishCourse } from '../../actions'
import { Copy, Form } from '@/components/form'
import { Cross } from '@/components/quiz'
import { ModuleTitle, Move } from '@/components/teacher'
import { requireSchool } from '@/lib/auth'
import { outline } from '@/lib/core/learning'
import { getDb } from '@/lib/db'
import { courses } from '@/lib/schema'

export const metadata: Metadata = { title: 'Kurs' }

export default async function CourseBuilder({ params }: PageProps<'/ustoz/kurslar/[id]'>) {
  const { school } = await requireSchool()
  const db = await getDb()
  const [course] = await db.select().from(courses).where(and(eq(courses.id, Number((await params).id) || 0), eq(courses.schoolId, school.id)))
  if (!course) notFound()
  const plan = await outline(db, course.id)
  const live = course.status === 'published'
  const h = await headers()
  const url = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}/k/${course.slug}`
  return <>
    <div className="stack">
      <Link href="/ustoz/kurslar" className="mute">Kurslar</Link>
      <h1>{course.title}</h1>
      <div className="row"><span className={`tag ${live ? 'ok' : ''}`}>{live ? 'Sotuvda' : 'Qoralama'}</span>
        <Link href={`/ustoz/kurslar/${course.id}/sozlama`} className="link">Narx va sozlamalar</Link>
        <Link href={`/k/${course.slug}`} className="link">Kurs sahifasi</Link></div>
    </div>
    <div className="stack" style={{ gap: 22 }}>
      {plan.map((m, i) => <section key={m.id} className="mod">
        <header><ModuleTitle key={m.title} id={m.id} title={m.title} /><Move kind="module" id={m.id} name={m.title} first={!i} last={i === plan.length - 1} />
          <Form action={deleteModule.bind(null, m.id)} submit={<><Cross /><span className="sr">{m.title}: oʻchirish</span></>} button="icon" className="" confirm={`“${m.title}” moduli oʻchirilsinmi?`} /></header>
        <ol>{m.lessons.map((l, k) => <li key={l.id}><Link href={`/ustoz/kurslar/${course.id}/dars/${l.id}`}>{l.title}</Link>{l.freePreview && <span className="tag">Bepul</span>}
          <Move kind="lesson" id={l.id} name={l.title} first={!i && !k} last={i === plan.length - 1 && k === m.lessons.length - 1} />
          <Form action={deleteLesson.bind(null, l.id)} submit={<><Cross /><span className="sr">{l.title}: oʻchirish</span></>} button="icon" className="" confirm={`“${l.title}” darsi, uning savollari va oʻquvchilarning undagi natijalari butunlay oʻchadi. Davom etasizmi?`} /></li>)}</ol>
        <Form action={addLesson.bind(null, m.id)} submit="Dars qoʻshish" button="btn line sm" className="row add"><input className="in" style={{ flex: '1 1 200px', minHeight: 38 }} name="title" required maxLength={200} aria-label={`${m.title}: yangi dars nomi`} placeholder="Yangi dars nomi" /></Form>
      </section>)}
      <Form key={plan.length} action={addModule.bind(null, course.id)} submit="Modul qoʻshish" button="btn line" className="row"><input className="in" style={{ flex: '1 1 200px', maxWidth: 420 }} name="title" required maxLength={200} aria-label="Yangi modul nomi" placeholder="Yangi modul nomi" /></Form>
    </div>
    <section className="panel stack">
      <h2>{live ? 'Kurs sotuvda' : 'Sotuvga chiqarish'}</h2>
      {live ? <><div className="row"><span style={{ overflowWrap: 'anywhere' }}>{url}</span><Copy text={url}>Nusxalash</Copy></div>
        <Form action={publishCourse.bind(null, course.id, false)} submit="Sotuvdan olish" button="link" className="stack" confirm="Yangi oʻquvchilar kursni sotib ololmaydi. Yozilganlar oʻqishda davom etadi. Olib qoʻyilsinmi?" /></>
        : <><p className="mute">Kurs {course.unlisted ? 'faqat havola orqali' : 'katalogda va maktabingiz sahifasida'} koʻrinadi. Keyin ham dars qoʻshib, oʻzgartira olasiz.</p>
          <Form action={publishCourse.bind(null, course.id, true)} submit="Sotuvga chiqarish" /></>}
    </section>
    {!live && <Form action={deleteCourse.bind(null, course.id)} submit="Kursni oʻchirish" button="link bad" confirm={`“${course.title}” kursi va barcha darslari butunlay oʻchadi. Davom etasizmi?`} />}
  </>
}
