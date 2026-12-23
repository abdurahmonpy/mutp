import Link from 'next/link'
import { headers } from 'next/headers'
import { approveOrder, gradeAttempt } from './actions'
import { Copy, Form } from '@/components/form'
import { Inbox } from '@/components/inbox'
import { RejectOrder } from '@/components/teacher'
import { requireSchool } from '@/lib/auth'
import { revenue } from '@/lib/core/commerce'
import { pendingAttempts } from '@/lib/core/learning'
import { getDb } from '@/lib/db'
import { day, showPhone, som, tashkent, time } from '@/lib/format'
import { schoolCourses, schoolOrders, studentCount } from '@/lib/queries'
import { files } from '@/lib/schema'
import { inArray } from 'drizzle-orm'

export default async function Today() {
  const { user, school } = await requireSchool()
  const db = await getDb()
  const now = tashkent(new Date())
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 5 * 3600_000)
  const [orders, answers, money, students, courses, h] = await Promise.all([
    schoolOrders(school.id, ['pending']), pendingAttempts(db, user.id), revenue(db, school.id, monthStart),
    studentCount(school.id), schoolCourses(school.id, true), headers()])
  const mimes = new Map(orders.length ? (await db.select({ id: files.id, mime: files.mime }).from(files).where(inArray(files.id, orders.map(o => o.order.receiptId)))).map(f => [f.id, f.mime]) : [])
  const url = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}/u/${school.handle}`
  const live = courses.some(c => c.status === 'published')
  const setup = [
    { done: !!school.cardNumber, text: 'Toʻlov kartangizni kiriting', href: '/ustoz/maktab' },
    { done: courses.some(c => c.lessons > 0), text: 'Kurs yarating va birinchi darsni qoʻshing', href: '/ustoz/kurslar' },
    { done: school.approved, text: 'Maktab tasdiqlanishini kuting. Buni biz qilamiz', href: null },
    { done: live, text: 'Kursni sotuvga chiqaring', href: '/ustoz/kurslar' },
  ]
  const idle = !orders.length && !answers.length
  return <>
    <div className="stack tight"><p className="mute">{day(new Date())}</p>
      <h1>{idle ? (live ? 'Kutayotgan ish yoʻq' : 'Maktabni ishga tushiramiz') : `${orders.length + answers.length} ta ish sizni kutmoqda`}</h1></div>

    {setup.some(x => !x.done) && <ol className="list">{setup.map((x, i) => <li key={i} className="row between">
      <span className="row"><span className="display num" style={{ fontSize: '1.3rem', width: 24, color: x.done ? 'var(--mute)' : 'var(--anor)' }}>{i + 1}</span>
        <span className={x.done ? 'mute' : ''}>{x.text}</span></span>
      {x.done ? <span className="tag ok">Tayyor</span> : x.href ? <Link href={x.href} className="btn line sm">Ochish</Link> : <span className="tag warn">Kutilmoqda</span>}</li>)}</ol>}

    <Inbox userId={user.id} skip="/ustoz" />

    {orders.length > 0 && <section className="stack"><div className="stack tight"><h2>Cheklar</h2><p className="mute">Tasdiqlashdan oldin pul kartangizga tushganini bank ilovangizda koʻring.</p></div>
      <ul className="list">{orders.map(({ order: o, title, student, phone }) => <li key={o.id} className="receipt">
        <a className="thumb" href={`/f/${o.receiptId}`} target="_blank" rel="noopener" aria-label={`${student} yuborgan chekni ochish`}>
          {mimes.get(o.receiptId)?.startsWith('image/') ? <img src={`/f/${o.receiptId}`} alt="" /> : 'PDF'}</a>
        <div className="stack tight"><p className="row" style={{ gap: '2px 14px' }}><span className="price">{som(o.amount)}</span><strong>{student}</strong></p>
          <p className="small mute">{title}, “{o.tariffName}”. {day(o.createdAt)}, {time(o.createdAt)}. <a href={`tel:+${phone}`}>{showPhone(phone)}</a></p></div>
        <div className="row"><Form action={approveOrder.bind(null, o.id)} submit="Tasdiqlash" button="btn sm" confirm={`${som(o.amount)} kartangizga tushganini koʻrdingizmi? Tasdiqlasangiz, kurs darhol ochiladi.`} /><RejectOrder id={o.id} student={student} /></div>
      </li>)}</ul></section>}

    {answers.length > 0 && <section className="stack"><h2>Tekshiriladigan javoblar</h2>
      {answers.map(({ attempt: a, student, lesson, course }) => <Form key={a.id} action={gradeAttempt.bind(null, a.id, a.longAnswers.map(x => x.id))} submit="Bahoni yuborish" button="btn" className="panel stack">
        <p><strong>{student}</strong> <span className="mute">{course}, {lesson}</span></p>
        {a.longAnswers.map(x => <fieldset key={x.id} className="stack"><legend className="mute" style={{ marginBottom: 8, whiteSpace: 'pre-line' }}>{x.question}</legend>
          <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{x.answer}</p>
          <div className="row" style={{ gap: 24 }}><label className="check"><input type="radio" name={`m-${x.id}`} value="ha" required /><span>Qabul</span></label><label className="check"><input type="radio" name={`m-${x.id}`} value="yoq" required /><span>Qabul emas</span></label></div></fieldset>)}
        <label className="field"><span>Izoh</span><textarea className="in" name="comment" maxLength={1000} style={{ minHeight: 70 }} placeholder="Nima yaxshi, nimani tuzatish kerak" /></label>
      </Form>)}</section>}

    {live && <>
      <dl className="facts"><div><dt>Shu oy tushum</dt><dd>{money.month ? som(money.month) : '0 soʻm'}</dd></div><div><dt>Jami tushum</dt><dd>{money.total ? som(money.total) : '0 soʻm'}</dd></div><div><dt>Sotuv</dt><dd>{money.sales}</dd></div><div><dt>Oʻquvchi</dt><dd>{students}</dd></div></dl>
      <section className="stack"><h2>Maktab havolasi</h2><div className="row"><span style={{ overflowWrap: 'anywhere' }}>{url}</span><Copy text={url}>Nusxalash</Copy></div><p className="mute">Uni Telegram kanalingiz va Instagram profilingizga qoʻying.</p></section>
    </>}
  </>
}
