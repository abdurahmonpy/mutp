import type { Metadata } from 'next'
import Link from 'next/link'
import { Cover, Footer, Header } from '@/components/ui'
import { Inbox } from '@/components/inbox'
import { requireUser } from '@/lib/auth'
import { day, som } from '@/lib/format'
import { myCourses, myOrders } from '@/lib/queries'

export const metadata: Metadata = { title: 'Oʻqishim' }
const STATUS = { pending: ['warn', 'Tekshirilmoqda'], approved: ['ok', 'Tasdiqlandi'], rejected: ['bad', 'Rad etildi'] } as const

export default async function Learning() {
  const user = await requireUser('/oqish')
  const [courses, orders] = await Promise.all([myCourses(user.id), myOrders(user.id)])
  const open = orders.filter(o => o.order.status !== 'approved')
  return <>
    <Header />
    <main className="page stack loose" style={{ paddingTop: 'clamp(28px, 4vw, 56px)' }}>
      <h1>Oʻqishim</h1>
      <Inbox userId={user.id} />
      {courses.length ? <div className="courses">{courses.map(c => {
        const pct = c.lessons ? Math.round(Math.min(1, c.done / c.lessons) * 100) : 0
        return <article key={c.id} className="stack">
          <Link href={`/oqish/${c.slug}`} className="course">
            <div className="cloth"><Cover fileId={c.coverId} seed={c.title} palette={c.palette} /></div>
            <div className="stack tight"><h3>{c.title}</h3><p className="mute small">{c.school}</p></div>
          </Link>
          <div className="stack tight"><div className="meter" role="progressbar" aria-valuenow={pct} aria-label="Oʻzlashtirish"><i style={{ width: `${pct}%` }} /></div>
            <p className="row between small"><span className="num">{c.lessons} darsdan {c.done} tasi</span>{c.certificate && <Link href={`/sertifikat/${c.certificate}`} className="link">Sertifikat</Link>}</p></div>
        </article>
      })}</div> : <div className="empty"><p>Hali kursga yozilmagansiz.</p><Link href="/kurslar" className="btn">Kurs tanlash</Link></div>}
      {open.length > 0 && <section className="stack"><h2>Toʻlovlar</h2>
        <ul className="list">{open.map(({ order: o, title, slug }) => <li key={o.id} className="row between">
          <div><Link href={`/k/${slug}/olish`}><strong>{title}</strong></Link><p className="mute small">{day(o.createdAt)}, {som(o.amount)}{o.rejectReason && `. Sababi: ${o.rejectReason}`}</p></div>
          <span className={`tag ${STATUS[o.status][0]}`}>{STATUS[o.status][1]}</span></li>)}</ul></section>}
    </main>
    <Footer />
  </>
}
