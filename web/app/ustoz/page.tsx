import Link from 'next/link'
import { Bars } from '@/components/charts'
import { Avatar, Blank, Delta, Head, toBars } from '@/components/desk-ui'
import { Copy } from '@/components/form'
import { Icon } from '@/components/icons'
import { requireDesk } from '@/lib/auth'
import { revenueByDay, totals } from '@/lib/core/stats'
import { getDb } from '@/lib/db'
import { origin } from '@/lib/desk'
import { day, som, tashkent } from '@/lib/format'
import { queue, schoolCourses, schoolStudents } from '@/lib/queries'

const money = (n: number) => n ? som(n) : '0 soʻm'

export default async function Today() {
  const { user, school, role, can } = await requireDesk()
  const db = await getDb(), scope = { schoolId: school.id }
  const [q, courses, students, sum, byDay, host] = await Promise.all([
    queue(school.id), schoolCourses(school.id, true), schoolStudents(school.id), totals(db, scope, 30), can('sales') ? revenueByDay(db, scope, 30) : [], origin()])
  const hour = tashkent(new Date()).getUTCHours()
  const hello = hour < 11 ? 'Xayrli tong' : hour < 18 ? 'Assalomu alaykum' : 'Xayrli kech'
  const url = `${host}/u/${school.handle}`
  const first = courses.at(-1)
  const steps = [
    { done: courses.length > 0, text: 'Kurs yarating', hint: 'Nomini yozsangiz bas, qolganini keyin toʻldirasiz', href: '/ustoz/kurslar' },
    { done: courses.some(c => c.lessons > 0), text: 'Birinchi darsni qoʻshing', hint: 'Video, matn, fayl yoki test', href: first ? `/ustoz/kurslar/${first.id}` : '/ustoz/kurslar' },
    { done: courses.some(c => c.price !== null), text: 'Narxni belgilang', hint: 'Bepul ham boʻlishi mumkin', href: first ? `/ustoz/kurslar/${first.id}/narx` : '/ustoz/kurslar' },
    { done: !!school.cardNumber, text: 'Toʻlov kartangizni kiriting', hint: 'Oʻquvchi pulni shu kartaga oʻtkazadi', href: '/ustoz/maktab/tolov' },
    { done: school.approved, text: 'Maktab tasdiqlanadi', hint: 'Buni Ustozxona jamoasi qiladi', href: null },
    { done: courses.some(c => c.status === 'published'), text: 'Kursni sotuvga chiqaring', hint: 'Shundan keyin havolani ulashasiz', href: first ? `/ustoz/kurslar/${first.id}` : '/ustoz/kurslar' },
  ]
  const left = role === 'owner' ? steps.filter(s => !s.done).length : 0
  const work = [
    can('sales') && { n: q.receipts, text: 'chek tasdiqlashni kutmoqda', icon: 'wallet' as const, href: '/ustoz/tekshirish' },
    { n: q.works, text: 'topshiriq bahoni kutmoqda', icon: 'quiz' as const, href: '/ustoz/tekshirish?tur=ishlar' },
    { n: q.questions, text: 'savolga javob berilmagan', icon: 'text' as const, href: '/ustoz/tekshirish?tur=savollar' },
  ].filter(w => w !== false).filter(w => w.n > 0)
  const stalled = students.filter(s => s.state === 'stalled')
  return <>
    <Head title={`${hello}, ${user.name.split(' ')[0]}`} hint={day(new Date())}>
      {can('content') && courses.length > 0 && <Link href="/ustoz/kurslar" className="btn line sm">Kurslarni ochish</Link>}
    </Head>

    {left > 0 && <section className="card stack">
      <div className="row between"><h2>Maktabni ishga tushirish</h2><span className="mute small">{steps.length} qadamdan {steps.length - left} tasi tayyor</span></div>
      <ol className="todo">{steps.map(s => <li key={s.text}><span className={`ring${s.done ? ' on' : ''}`}>{s.done && <Icon name="check" size={14} />}</span>
        <div className="grow"><p className={s.done ? 'mute' : ''}><strong>{s.text}</strong></p>{!s.done && <p className="mute small">{s.hint}</p>}</div>
        {!s.done && (s.href ? <Link href={s.href} className="btn line sm">Ochish</Link> : <span className="tag warn">Kutilmoqda</span>)}</li>)}</ol>
    </section>}

    {can('sales') && <div className="kpis">
      <div><span className="k">30 kunlik tushum</span><span className="v">{money(sum.amount)}</span><Delta now={sum.amount} before={sum.amountPrev} days={30} /></div>
      <div><span className="k">Sotuvlar</span><span className="v">{sum.sales}</span><Delta now={sum.sales} before={sum.salesPrev} days={30} /></div>
      <div><span className="k">Yangi yozilganlar</span><span className="v">{sum.joined}</span><Delta now={sum.joined} before={sum.joinedPrev} days={30} /></div>
      <Link href="/ustoz/oquvchilar"><span className="k">Jami oʻquvchi</span><span className="v">{sum.students}</span><span className="delta">{sum.active} tasi 30 kun ichida kirgan</span></Link>
    </div>}

    <div className="cols">
      <div className="stack" style={{ gap: 22 }}>
        <section className="card stack"><h2>Sizni kutayotgan ishlar</h2>
          {work.length ? <ul className="todo">{work.map(w => <li key={w.text}><Icon name={w.icon} /><p className="grow"><strong className="num">{w.n} ta</strong> {w.text}</p><Link href={w.href} className="btn sm">Tekshirish</Link></li>)}</ul>
            : <p className="mute">Hammasi tekshirilgan. Yangi {can('sales') ? 'chek, topshiriq' : 'topshiriq'} yoki savol kelsa shu yerda chiqadi.</p>}
        </section>
        {can('sales') && <section className="card stack"><div className="row between"><h2>Tushum, 30 kun</h2><Link href="/ustoz/statistika" className="link small">Toʻliq statistika</Link></div>
          <Bars data={toBars(byDay)} title="30 kunlik tushum" money /></section>}
      </div>
      <div className="stack" style={{ gap: 22 }}>
        <section className="card stack"><div className="stack tight"><h2>Eslatib qoʻyish kerak</h2><p className="mute small">Bir haftadan beri dars ochmaganlar</p></div>
          {stalled.length ? <><ul className="todo">{stalled.slice(0, 5).map(s => <li key={s.id}><Avatar name={s.name} /><div className="grow"><Link href={`/ustoz/oquvchilar/${s.id}`}><strong>{s.name}</strong></Link><p className="mute small">{s.title}, {s.percent}%</p></div></li>)}</ul>
            <Link href={can('news') ? '/ustoz/xabarlar?kimga=stalled' : '/ustoz/oquvchilar?holat=stalled'} className="btn line sm">{can('news') ? `${stalled.length} kishiga xabar yozish` : 'Hammasini koʻrish'}</Link></>
            : <p className="mute">Toʻxtab qolgan oʻquvchi yoʻq.</p>}
        </section>
        {school.approved && <section className="card stack"><h2>Maktab havolasi</h2><p className="quote small">{url}</p><div className="row"><Copy text={url}>Nusxalash</Copy><a className="btn line sm" href={`https://t.me/share/url?url=${encodeURIComponent(`${url}?manba=telegram`)}`} target="_blank" rel="noopener">Telegramda ulashish</a></div></section>}
      </div>
    </div>
    {!can('sales') && !students.length && <div className="card"><Blank icon="people" title="Hali oʻquvchi yoʻq" /></div>}
  </>
}
