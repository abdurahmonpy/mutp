import Link from 'next/link'
import { Bars } from '@/components/charts'
import { Avatar, Blank, Delta, toBars } from '@/components/desk-ui'
import { Count } from '@/components/count'
import { Copy } from '@/components/form'
import { Icon, Stars } from '@/components/icons'
import { Stage, type Thing } from '@/components/stage'
import { tint } from '@/components/ui'
import { requireDesk } from '@/lib/auth'
import { revenueByDay, totals } from '@/lib/core/stats'
import { getDb } from '@/lib/db'
import { origin } from '@/lib/desk'
import { ago, som, tashkent, day } from '@/lib/format'
import { queue, recentActivity, schoolCourses, schoolStudents } from '@/lib/queries'

const money = (n: number) => n ? som(n) : '0 soʻm'

export default async function Today() {
  const { user, school, role, can } = await requireDesk()
  const db = await getDb(), scope = { schoolId: school.id }
  const [q, courses, students, sum, byDay, host, feed] = await Promise.all([
    queue(school.id), schoolCourses(school.id, true), schoolStudents(school.id), totals(db, scope, 30), can('sales') ? revenueByDay(db, scope, 30) : [], origin(), recentActivity(school.id, can('sales'))])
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
  // Peshtaxta: maktabning kurslari kitob bo'lib turadi, bosilsa shu kurs ochiladi
  const shelf = courses.slice(0, 6), wait = work.reduce((n, w) => n + w.n, 0)
  const books: Thing[] = shelf.length ? shelf.map((c, i, a) => ({ shape: 'kitob', palette: c.palette, seed: c.title, label: c.title, href: can('content') ? `/ustoz/kurslar/${c.id}` : undefined, cover: c.coverId, floor: -.62, at: [a.length > 1 ? -.7 + 1.4 * i / (a.length - 1) : 0, 0], turn: [.06, -.42, 0], size: a.length > 4 ? 1.1 : 1.4 }))
    : [{ shape: 'kitob', palette: school.palette, seed: school.name, at: [0, 0], size: 1.5, turn: [.12, -.5, .1] }, { shape: 'qalam', palette: 'firuza', at: [-.55, .2], turn: [0, .2, -.7] }, { shape: 'doppi', palette: 'tun', at: [.55, .1], turn: [.55, .4, -.12] }]
  const stalled = students.filter(s => s.state === 'stalled')
  return <>
    <section className="loomhero shop" style={tint(school.palette)}>
      <div className="say"><p>{day(new Date())}</p><h1>{hello}, {user.name.split(' ')[0]}</h1>
        <p className="next">{wait ? `${wait} ta ish javobingizni kutmoqda.` : courses.length ? 'Kutib turgan ish yoʻq.' : 'Peshtaxta boʻsh. Birinchi kursingizni qoʻying.'}</p>
        <div className="row">{wait > 0 && <Link href={work[0].href} className="btn gold">Tekshirish</Link>}{can('content') && <Link href="/ustoz/kurslar" className={courses.length ? 'btn glass' : 'btn gold'}>{courses.length ? 'Kurslarni ochish' : 'Kurs yaratish'}</Link>}</div></div>
      <div className="counter"><Stage mode={shelf.length ? 'stand' : 'float'} things={books} /></div>
    </section>

    {left > 0 && <section className="card stack">
      <div className="row between"><h2>Maktabni ishga tushirish</h2><span className="mute small">{steps.length} qadamdan {steps.length - left} tasi tayyor</span></div>
      <ol className="todo">{steps.map(s => <li key={s.text}><span className={`ring${s.done ? ' on' : ''}`}>{s.done && <Icon name="check" size={14} />}</span>
        <div className="grow"><p className={s.done ? 'mute' : ''}><strong>{s.text}</strong></p>{!s.done && <p className="mute small">{s.hint}</p>}</div>
        {!s.done && (s.href ? <Link href={s.href} className="btn line sm">Ochish</Link> : <span className="tag warn">Kutilmoqda</span>)}</li>)}</ol>
    </section>}

    {can('sales') && <div className="pulse">
      <section className="card cash"><div className="row between"><h2>30 kunlik tushum</h2><Link href="/ustoz/statistika" className="link small">Toʻliq statistika</Link></div>
        <div className="big"><Count>{String(money(sum.amount))}</Count><Delta now={sum.amount} before={sum.amountPrev} days={30} /></div>
        <Bars data={toBars(byDay)} title="30 kunlik tushum" money /></section>
      <Link href="/ustoz/sotuvlar" className="tile sun"><Icon name="wallet" size={24} /><span>Sotuvlar</span><Count>{String(sum.sales)}</Count><Delta now={sum.sales} before={sum.salesPrev} days={30} /></Link>
      <Link href="/ustoz/oquvchilar" className="tile sky"><Icon name="plus" size={24} /><span>Yangi yozilganlar</span><Count>{String(sum.joined)}</Count><Delta now={sum.joined} before={sum.joinedPrev} days={30} /></Link>
      <Link href="/ustoz/oquvchilar" className="tile rose"><Icon name="people" size={24} /><span>Jami oʻquvchi</span><Count>{String(sum.students)}</Count><span className="delta">{sum.active} tasi 30 kun ichida kirgan</span></Link>
    </div>}

    <div className="cols">
      <div className="stack loose">
        <section className={`card stack${work.length ? ' hot' : ''}`}><h2>Sizni kutayotgan ishlar</h2>
          {work.length ? <ul className="jobs">{work.map(w => <li key={w.text}><Link href={w.href}><b>{w.n}</b><span>{w.text}</span><Icon name={w.icon} size={22} /></Link></li>)}</ul>
            : <p className="mute">Hammasi tekshirilgan. Yangi {can('sales') ? 'chek, topshiriq' : 'topshiriq'} yoki savol kelsa shu yerda chiqadi.</p>}
        </section>
        <section className="card stack"><h2>Maktabda nima boʻldi</h2>
          {feed.length ? <ol className="feed">{feed.map((x, i) => <li key={i} className={x.kind}><Avatar name={x.name} /><div className="grow"><p><Link href={x.href} className="main-link">{x.name}</Link> {x.kind === 'sold' ? 'kursni sotib oldi' : x.kind === 'joined' ? 'kursga yozildi' : x.kind === 'done' ? 'kursni tugatdi' : 'sharh qoldirdi'}</p><p className="mute small">{x.course}, {ago(x.at)}</p></div>
            {x.kind === 'sold' ? <strong className="num gain">+{som(x.amount)}</strong> : x.kind === 'said' ? <Stars value={x.rating} /> : <span className="dot"><Icon name={x.kind === 'done' ? 'award' : 'plus'} size={18} /></span>}</li>)}</ol>
            : <p className="mute">Birinchi oʻquvchi yozilganda, shu yerda koʻrinadi.</p>}</section>
      </div>
      <div className="stack loose">
        {school.approved && <section className="card stack share"><h2>Maktab havolasini ulashing</h2><p className="addr">{url.replace(/^https?:\/\//, '')}</p><div className="row"><Copy text={url} className="btn sm">Nusxalash</Copy><a className="btn line sm" href={`https://t.me/share/url?url=${encodeURIComponent(`${url}?manba=telegram`)}`} target="_blank" rel="noopener">Telegramda ulashish</a></div></section>}
        <section className="card stack"><div className="stack tight"><h2>Eslatib qoʻyish kerak</h2><p className="mute small">Bir haftadan beri dars ochmaganlar</p></div>
          {stalled.length ? <><ul className="todo">{stalled.slice(0, 5).map(s => <li key={s.id}><Avatar name={s.name} /><div className="grow"><Link href={`/ustoz/oquvchilar/${s.id}`} className="main-link">{s.name}</Link><p className="mute small">{s.title}, {s.percent}%</p></div></li>)}</ul>
            <Link href={can('news') ? '/ustoz/xabarlar?kimga=stalled' : '/ustoz/oquvchilar?holat=stalled'} className="btn line sm">{can('news') ? `${stalled.length} kishiga xabar yozish` : 'Hammasini koʻrish'}</Link></>
            : <p className="mute">Toʻxtab qolgan oʻquvchi yoʻq.</p>}
        </section>
      </div>
    </div>
    {!can('sales') && !students.length && <div className="card"><Blank icon="people" title="Hali oʻquvchi yoʻq" /></div>}
  </>
}
