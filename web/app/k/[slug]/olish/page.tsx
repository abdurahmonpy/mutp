import type { Metadata } from 'next'
import { and, desc, eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Copy, FileDrop, Form } from '@/components/form'
import { Footer, Header } from '@/components/ui'
import { buy } from '@/app/actions'
import { requireUser } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { day, showCard, som, time } from '@/lib/format'
import { courseBySlug, courseTariffs, enrollmentOf } from '@/lib/queries'
import { orders } from '@/lib/schema'

export const metadata: Metadata = { title: 'Kursni olish', robots: 'noindex' }

export default async function Checkout({ params, searchParams }: PageProps<'/k/[slug]/olish'>) {
  const { slug } = await params
  const wanted = Number((await searchParams).tarif)
  const user = await requireUser(`/k/${slug}/olish${wanted ? `?tarif=${wanted}` : ''}`)
  const row = await courseBySlug(slug)
  if (!row || row.course.status !== 'published' || !row.school.approved) notFound()
  const { course, school } = row
  if (await enrollmentOf(user.id, course.id)) redirect(`/oqish/${slug}`)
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
      <p className="lead">{day(last.createdAt)}, {time(last.createdAt)} da yuborilgan. Ustoz pul tushganini koʻrgach, kurs “Oʻqishim” boʻlimida ochiladi.</p>
      <dl className="facts"><div><dt>Summa</dt><dd>{som(last.amount)}</dd></div><div><dt>Tarif</dt><dd>{last.tariffName}</dd></div></dl>
      {school.telegram && <p>Uzoq kutsangiz, ustozga yozing: <a href={`https://t.me/${school.telegram}`} target="_blank" rel="noopener">@{school.telegram}</a></p>}
      <div><Link href="/oqish" className="btn">Oʻqishimga oʻtish</Link></div>
    </div></main><Footer /></>

  const action = buy.bind(null, course.id, tariff.id)
  return <>
    <Header />
    <main className="page" style={{ paddingTop: 40 }}>
      <div className="stack tight">{back}<h1>{tariff.price ? 'Toʻlov' : 'Kursga yozilish'}</h1></div>
      <div className="pay">
        <div className="stack loose">
          {last?.status === 'rejected' && <p className="note bad">Oldingi chek rad etildi: {last.rejectReason} Pul oʻtgan boʻlsa, toʻgʻri chekni qayta yuklang.</p>}
          {tariff.price === 0 ? <Form action={action} submit="Kursni ochish" button="btn big" className="stack"><p className="lead">Bu tarif bepul. Kurs darhol ochiladi.</p></Form>
            : !school.cardNumber ? <p className="note warn">Ustoz hali toʻlov kartasini kiritmagan. {school.telegram && <>Unga yozing: <a href={`https://t.me/${school.telegram}`}>@{school.telegram}</a></>}</p>
              : <Form action={action} submit="Chekni yuborish" button="btn big"><ol className="steps">
                <li><div className="stack">
                  <h3>Bank ilovangizdan aynan {som(tariff.price)} oʻtkazing</h3>
                  <div className="panel stack"><p className="card-no">{showCard(school.cardNumber)}</p>
                    <div className="row between"><span className="mute">{school.cardHolder}</span><Copy text={school.cardNumber}>Raqamni nusxalash</Copy></div></div>
                </div></li>
                <li><div className="stack">
                  <h3>Chekni yuklang</h3>
                  <FileDrop name="receipt" access="receipt" accept="image/jpeg,image/png,image/webp,application/pdf" label="Chek rasmini tanlang" hint="JPG, PNG, WEBP yoki PDF, 8 MB gacha" />
                  <p className="small mute">Chekda summa, sana va karta oxirgi raqamlari koʻrinsin. Uni faqat ustoz koʻradi.</p>
                </div></li>
              </ol></Form>}
        </div>
        <aside className="stack">
          <h3>Tanlangan tarif</h3>
          {tariffs.map(t => <Link key={t.id} href={`?tarif=${t.id}`} replace className="panel stack tight" style={{ textDecoration: 'none', padding: 16, borderColor: t.id === tariff.id ? 'var(--ink)' : undefined }} aria-current={t.id === tariff.id || undefined}>
            <span className="row between"><strong>{t.name}</strong><span className="price">{som(t.price)}</span></span>
            {t.description && <span className="small mute">{t.description}</span>}</Link>)}
        </aside>
      </div>
    </main>
    <Footer />
  </>
}
