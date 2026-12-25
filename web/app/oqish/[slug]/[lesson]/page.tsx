import type { Metadata } from 'next'
import { and, asc, eq } from 'drizzle-orm'
import { after } from 'next/server'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { addComment, finishLesson } from '@/app/actions'
import { LessonBody } from '@/components/body'
import { Form } from '@/components/form'
import { LessonQuiz } from '@/components/lesson-quiz'
import { ReviewForm } from '@/components/review-form'
import { NotePad } from '@/components/notepad'
import { Cheer } from '@/components/cheer'
import { Header, tint } from '@/components/ui'
import { Strip, Weave } from '@/components/weave'
import { currentUser } from '@/lib/auth'
import { lessonAttempts, openLesson } from '@/lib/core/learning'
import { mayReview } from '@/lib/core/people'
import { getDb } from '@/lib/db'
import { day, showPhone, time } from '@/lib/format'
import { rulesOf } from '@/lib/site'
import { staffIds } from '@/lib/queries'
import { byTeacher, publicQuestion } from '@/lib/quiz'
import { comments, enrollments, notes, reviews, users } from '@/lib/schema'

export const metadata: Metadata = { title: 'Dars', robots: 'noindex' }

export default async function LessonPage({ params, searchParams }: PageProps<'/oqish/[slug]/[lesson]'>) {
  const { slug, lesson: raw } = await params
  const id = /^\d{1,9}$/.test(raw) ? Number(raw) : 0
  const [db, user] = [await getDb(), await currentUser()]
  const open = await openLesson(db, user, id)
  if (!open || open.course.slug !== slug) notFound()
  if (!open.allowed) redirect(open.enrollment || open.expired ? `/oqish/${slug}` : user ? `/k/${slug}` : `/kirish?keyin=/oqish/${slug}/${id}`)
  const rules = rulesOf(open.school)
  const { lesson, course, enrollment, plan, done, locked, dates, isStaff } = open
  if (enrollment && Date.now() - (enrollment.lastSeenAt?.getTime() ?? 0) > 5 * 60_000)
    after(() => db.update(enrollments).set({ lastSeenAt: new Date() }).where(eq(enrollments.id, enrollment.id)))

  const flat = plan.flatMap(m => m.lessons)
  const at = flat.findIndex(l => l.id === id)
  const reachable = (l?: (typeof flat)[number]) => l && !locked.has(l.id) && (enrollment || isStaff || l.freePreview) ? l : null
  const [prev, next] = [reachable(flat[at - 1]), reachable(flat[at + 1])]
  const isDone = done.has(id), fresh = Number((await searchParams).tugadi) || 0
  const part = plan.find(m => m.lessons.some(l => l.id === id))
  const tries = enrollment ? await lessonAttempts(db, enrollment.id, id) : []
  const waiting = tries.some(t => t.pending)
  const left = lesson.maxAttempts ? lesson.maxAttempts - tries.length : Infinity
  const graded = tries.filter(t => !t.pending)
  const comment = graded[0]?.comment // eski urinishning izohi yangisini chalg'itmasin
  const homework = lesson.questions.every(q => byTeacher(q.kind))
  const talk = await db.select({ c: comments, author: users.name }).from(comments).innerJoin(users, eq(users.id, comments.authorId))
    .where(eq(comments.lessonId, id)).orderBy(asc(comments.id))
  const note = enrollment ? (await db.select({ text: notes.text }).from(notes).where(and(eq(notes.enrollmentId, enrollment.id), eq(notes.lessonId, id))))[0]?.text ?? '' : ''
  const staff = await staffIds(open.school.id)
  const askReview = rules.reviews && enrollment && mayReview(done.size, flat.length) && !(await db.select().from(reviews).where(eq(reviews.enrollmentId, enrollment.id))).length
  const afterThis = flat[at + 1] ? `/oqish/${slug}/${flat[at + 1].id}` : `/kabinet/kurslar/${slug}`

  return <>
    <Header />
    <div className="learn" style={tint(open.school.palette)}>
      <nav className="toc" aria-label="Kurs dasturi">
        <Link href={enrollment ? `/kabinet/kurslar/${slug}` : `/k/${slug}`} className="small mute" style={{ display: 'block' }}>{enrollment ? 'Kabinetim' : 'Kurs sahifasi'}</Link>
        <p><strong>{course.title}</strong></p>
        {enrollment && <Weave percent={flat.length ? Math.round((done.size / flat.length) * 100) : 0} seed={course.title} palette={open.school.palette} />}
        {enrollment && <p className="small mute num">{flat.length} darsdan {done.size} tasi tugadi</p>}
        {plan.map(m => <div key={m.id}><h3>{m.title}</h3><ol>{m.lessons.map(l => {
          const ok = reachable(l)
          const row = <><i className={`st${done.has(l.id) ? ' done' : ''}`} /><span>{l.title}{done.has(l.id) && <span className="sr"> (tugagan)</span>}{!ok && <span className="sr"> (yopiq)</span>}</span></>
          return <li key={l.id}>{ok ? <Link href={`/oqish/${slug}/${l.id}`} aria-current={l.id === id ? 'page' : undefined}>{row}</Link> : <span className="off">{row}{dates.has(l.id) && <span className="small nowrap">{day(dates.get(l.id)!)}</span>}</span>}</li>
        })}</ol></div>)}
      </nav>
      <main>
        <header className="lhead"><div>
          <p>{part?.title}, {at + 1}-dars</p>
          <h1>{lesson.title}</h1>
          <Strip lessons={flat.map(l => ({ on: done.has(l.id), now: l.id === id, fresh: l.id === fresh && done.has(l.id) }))} seed={course.title} palette={open.school.palette} />
        </div></header>
        <Cheer mark="tugadi" palette={open.school.palette} seed={course.title} />
        <div className="lesson">
        {isStaff && <p className="note">Darsni oʻquvchi koʻzi bilan koʻryapsiz. <Link href={`/ustoz/kurslar/${course.id}/dars/${id}`}>Tahrirlash</Link></p>}
        {lesson.blocks.length > 0 && <LessonBody blocks={lesson.blocks} mark={course.watermark && enrollment && user ? showPhone(user.phone) : undefined} />}
        {lesson.questions.length > 0 && <section className="stack loose">
          <div className="stack tight"><h2>{homework ? 'Topshiriq' : 'Test'}</h2>
            <p className="mute">{lesson.questions.length > 1 && `Oʻtish uchun ${lesson.passPercent}% kerak.`}{lesson.maxAttempts > 0 && ` Jami ${lesson.maxAttempts} ta urinish, ${Math.max(0, left)} tasi qoldi.`}{!homework && graded.length > 0 && ` Eng yaxshi natijangiz: ${Math.round(Math.max(...graded.map(t => t.score)))}%.`}</p></div>
          {comment && <div className="note"><strong>Ustoz izohi</strong><p style={{ whiteSpace: 'pre-line' }}>{comment}</p></div>}
          {!enrollment ? <p className="note">{isStaff ? homework ? 'Topshiriqni oʻquvchilar yuboradi.' : 'Testni oʻquvchilar yechadi.' : homework ? 'Topshiriqni yuborish uchun kursga yoziling.' : 'Testni yechish uchun kursga yoziling.'}</p>
            : <LessonQuiz key={id} palette={open.school.palette} seed={course.title} lessonId={id} questions={lesson.questions.map(publicQuestion)} passPercent={lesson.passPercent} canTry={!waiting && !isDone && left > 0}>
              {waiting ? <p className="note warn">Javobingizni ustoz tekshirmoqda. Natija shu yerda chiqadi.</p>
                : isDone ? <p className="note ok">{homework ? 'Ishingiz qabul qilindi.' : 'Siz bu testdan oʻtgansiz.'}</p>
                  : <p className="note bad">Urinishlar tugagan. {rules.questions && ' Ustozga pastdagi savollar boʻlimida yozing.'}</p>}
            </LessonQuiz>}
        </section>}
        {enrollment && <NotePad key={id} lessonId={id} initial={note} />}
        <div className="nextbar">
          {prev ? <Link className="btn line" href={`/oqish/${slug}/${prev.id}`}>Oldingi dars</Link> : <span />}
          {enrollment && !isDone && !lesson.questions.length ? <Form action={finishLesson.bind(null, id, afterThis)} submit={flat[at + 1] ? 'Tugatdim, keyingisi' : 'Kursni tugatish'} className="" />
            : next ? <Link className="btn" href={`/oqish/${slug}/${next.id}`}>Keyingi dars</Link>
              : !enrollment && !isStaff ? <Link className="btn" href={`/k/${slug}`}>Toʻliq kursni olish</Link>
                : enrollment?.certificateCode ? <Link className="btn" href={`/sertifikat/${enrollment.certificateCode}?yangi=1`}>Sertifikatni ochish</Link> : <span />}
        </div>
        {askReview && <ReviewForm courseId={course.id} />}
        {(rules.questions ? enrollment || isStaff || talk.length > 0 : isStaff) && <section className="stack" id="savollar"><h2>Savollar</h2>
          {talk.filter(t => !t.c.parentId).map(t => <article key={t.c.id} className="panel stack">
            <Comment t={t} staff={staff} />
            {talk.filter(r => r.c.parentId === t.c.id).map(r => <div key={r.c.id} style={{ paddingLeft: 20, borderLeft: '2px solid var(--line)' }}><Comment t={r} staff={staff} /></div>)}
            {(enrollment || isStaff) && <details><summary className="link small" style={{ cursor: 'pointer' }}>Javob yozish</summary>
              <Form key={talk.length} action={addComment.bind(null, id, t.c.id)} submit="Javobni yuborish" button="btn sm" className="stack"><textarea className="in" name="text" aria-label="Javob" required style={{ marginTop: 10 }} /></Form></details>}
          </article>)}
          {(enrollment || isStaff) && <Form key={`new${talk.length}`} action={addComment.bind(null, id, null)} submit="Savolni yuborish" button="btn line">
            <label className="field"><span>{isStaff ? 'Oʻquvchilarga yozish' : 'Tushunmagan joyingizni soʻrang'}</span><textarea className="in" name="text" required /></label></Form>}
        </section>}
        </div>
      </main>
    </div>
  </>
}

function Comment({ t, staff }: { t: { c: typeof comments.$inferSelect; author: string }; staff: Set<number> }) {
  return <div className="stack tight"><p className="small"><strong>{t.author}</strong> {staff.has(t.c.authorId) && <span className="tag">Ustoz</span>} <span className="mute">{day(t.c.createdAt)}, {time(t.c.createdAt)}</span></p>
    <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{t.c.text}</p></div>
}
