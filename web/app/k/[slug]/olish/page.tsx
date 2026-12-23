import type { Metadata } from 'next'
import { and, desc, eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Checkout as Pay } from '@/components/checkout'
import { Form } from '@/components/form'
import { Footer, Header } from '@/components/ui'
import { buy } from '@/app/actions'
import { requireUser } from '@/lib/auth'
import { cleanSource } from '@/lib/core/commerce'
import { isActive } from '@/lib/core/people'
import { getDb } from '@/lib/db'
import { day, som, time } from '@/lib/format'
import { courseBySlug, courseTariffs, enrollmentOf } from '@/lib/queries'
import { orders } from '@/lib/schema'

export const metadata: Metadata = { title: 'Kursni olish', robots: 'noindex' }

export default async function Checkout({ params, searchParams }: PageProps<'/k/[slug]/olish'>) {
  const { slug } = await params
  const sp = await searchParams, wanted = Number(sp.tarif) || 0, source = cleanSource(sp.manba)
  const keep = (tarif: number) => `?${new URLSearchParams({ ...(tarif && { tarif: String(tarif) }), ...(source && { manba: source }) })}`
  const user = await requireUser(`/k/${slug}/olish${keep(wanted)}`)
  const row = await courseBySlug(slug)
  if (!row || row.course.status !== 'published' || !row.school.approved) notFound()
  const { course, school } = row
  const mine = await enrollmentOf(user.id, course.id)
  if (mine && isActive(mine)) redirect(`/oqish/${slug}`)
  const tariffs = await courseTariffs(course.id)
  const tariff = tariffs.find(t => t.id === wanted) ?? tariffs[0]
  if (!tariff) notFound()
  const [last] = await (await getDb()).select().from(orders)
    .where(and(eq(orders.courseId, course.id), eq(orders.studentId, user.id))).orderBy(desc(orders.id)).limit(1)

  const back = <Link href={`/k/${slug}`} className="mute">{course.title}</Link>
  if (last?.status === 'pending') return <>
    <Header />
    <main className="page" style={{ paddingTop: 48 }}><div className="stack" style={{ maxWidth: 620 }}>
      {back}<h1>Chekingiz ustozda</h1>
      <p className="lead">{day(last.createdAt)}, {time(last.createdAt)} da yuborilgan. Ustoz pul tushganini koʻrgach, kurs kabinetingizda ochiladi.</p>
      <dl className="facts"><div><dt>Summa</dt><dd>{som(last.amount)}</dd></div><div><dt>Tarif</dt><dd>{last.tariffName}</dd></div></dl>
      {school.telegram && <p>Uzoq kutsangiz, ustozga yozing: <a href={`https://t.me/${school.telegram}`} target="_blank" rel="noopener">@{school.telegram}</a></p>}
      <div><Link href="/kabinet" className="btn">Kabinetimga oʻtish</Link></div>
    </div></main><Footer /></>

  return <>
    <Header />
    <main className="page" style={{ paddingTop: 40 }}>
      <div className="stack tight">{back}<h1>{tariff.price ? 'Toʻlov' : 'Kursga yozilish'}</h1></div>
      <div className="pay">
        <div className="stack loose">
          {last?.status === 'rejected' && <p className="note bad">Oldingi chek rad etildi: {last.rejectReason?.replace(/[.\s]*$/, '.')} Pul oʻtgan boʻlsa, toʻgʻri chekni qayta yuklang.</p>}
          {tariff.price === 0 ? <Form action={buy.bind(null, course.id, tariff.id)} submit="Kursni ochish" button="btn big" className="stack"><input type="hidden" name="source" value={source} /><p className="lead">Bu tarif bepul. Kurs darhol ochiladi.</p></Form>
            : !school.cardNumber ? <p className="note warn">Ustoz hali toʻlov kartasini kiritmagan. {school.telegram && <>Unga yozing: <a href={`https://t.me/${school.telegram}`}>@{school.telegram}</a></>}</p>
              : <Pay key={tariff.id} courseId={course.id} tariff={{ id: tariff.id, price: tariff.price }} card={school.cardNumber} holder={school.cardHolder} source={source} />}
        </div>
        <aside className="stack">
          <h3>Tanlangan tarif</h3>
          {tariffs.map(t => <Link key={t.id} href={keep(t.id)} replace className="panel stack tight" style={{ textDecoration: 'none', padding: 16, borderColor: t.id === tariff.id ? 'var(--ink)' : undefined }} aria-current={t.id === tariff.id || undefined}>
            <span className="row between"><strong>{t.name}</strong><span className="price">{som(t.price)}</span></span>
            {t.description && <span className="small mute">{t.description}</span>}<span className="small mute">{t.accessDays ? `${t.accessDays} kun ochiq turadi` : 'Muddatsiz ochiq'}</span></Link>)}
        </aside>
      </div>
    </main>
    <Footer />
  </>
}
