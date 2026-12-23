import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Cover, Footer, Header } from '@/components/ui'
import { currentUser } from '@/lib/auth'
import { outline } from '@/lib/core/learning'
import { getDb } from '@/lib/db'
import { som } from '@/lib/format'
import { courseBySlug, courseTariffs, enrollmentOf } from '@/lib/queries'

export async function generateMetadata({ params }: PageProps<'/k/[slug]'>): Promise<Metadata> {
  const row = await courseBySlug((await params).slug)
  return row ? { title: row.course.title, description: row.course.summary || undefined, robots: row.course.unlisted ? 'noindex' : undefined } : {}
}

export default async function CoursePage({ params }: PageProps<'/k/[slug]'>) {
  const { slug } = await params
  const row = await courseBySlug(slug)
  const user = await currentUser()
  if (!row) notFound()
  const { course: c, school: s, owner } = row
  const isOwner = user?.id === s.ownerId
  const mine = user ? await enrollmentOf(user.id, c.id) : null
  if ((c.status !== 'published' || !s.approved) && !isOwner && !mine) notFound()
  const [plan, tariffs] = await Promise.all([outline(await getDb(), c.id), courseTariffs(c.id)])
  const total = plan.reduce((n, m) => n + m.lessons.length, 0)
  return <>
    <Header />
    <main className="page course-page">
      <div className="stack intro">
          <Link href={`/u/${s.handle}`} className="mute">{s.name}</Link>
          <h1>{c.title}</h1>
          {c.summary && <p className="lead">{c.summary}</p>}
          <div className="row small"><span className="tag">{total} ta dars</span>{c.level && <span className="tag">{c.level}</span>}{c.category && <span className="tag">{c.category}</span>}</div>
        </div>
      <aside className="buy">
        <div className="cloth"><Cover fileId={c.coverId} seed={c.title} palette={s.palette} alt="" /></div>
        <div className="body">
          {mine ? <><p><strong>Bu kurs sizda bor.</strong></p><Link className="btn wide" href={`/oqish/${slug}`}>Darsga oʻtish</Link></>
            : isOwner ? <><p className="mute">Bu sizning kursingiz. Oʻquvchilar bu yerda tariflarni koʻradi.</p><Link className="btn wide" href={`/ustoz/kurslar/${c.id}`}>Kursni tahrirlash</Link></>
              : tariffs.length ? (
                <form action={`/k/${slug}/olish`} className="stack">
                  {tariffs.length === 1 ? <>
                    <div className="row" style={{ alignItems: 'baseline' }}><span className="price big">{som(tariffs[0].price)}</span>{tariffs[0].oldPrice && <span className="old num">{som(tariffs[0].oldPrice)}</span>}</div>
                    {tariffs[0].description && <p className="mute">{tariffs[0].description}</p>}
                    <input type="hidden" name="tarif" value={tariffs[0].id} />
                  </> : <fieldset><legend className="sr">Tarifni tanlang</legend>{tariffs.map((t, i) => (
                    <label key={t.id} className="tariff"><input type="radio" name="tarif" value={t.id} defaultChecked={i === 0} />
                      <span className="stack tight"><span className="row between"><strong>{t.name}</strong><span className="price">{som(t.price)}</span></span>
                        {t.oldPrice && <span className="old small num">{som(t.oldPrice)}</span>}
                        {t.description && <span className="mute small">{t.description}</span>}</span>
                    </label>))}</fieldset>}
                  <button className="btn big wide">{tariffs.every(t => t.price === 0) ? 'Bepul boshlash' : 'Kursni olish'}</button>
                </form>) : <p className="mute">Narx hali belgilanmagan.</p>}
        </div>
      </aside>
      <div className="details">
        {c.outcomes.length > 0 && <section className="stack"><h2>Kurs oxirida</h2><ul className="outcomes">{c.outcomes.map(o => <li key={o}>{o}</li>)}</ul></section>}
        {plan.length > 0 && <section className="stack"><h2>Dasturi</h2>
          <ol className="plan">{plan.map(m => (
            <li key={m.id}><h3>{m.title}</h3>
              <ol>{m.lessons.map(l => <li key={l.id}><span>{l.title}</span>{l.freePreview && <Link className="link small" href={`/oqish/${slug}/${l.id}`}>Bepul koʻrish</Link>}</li>)}</ol>
            </li>))}
          </ol></section>}
        {c.description && <section className="stack"><h2>Batafsil</h2><p className="prose">{c.description}</p></section>}
        <section className="stack"><h2>Ustoz</h2><p>{owner}, <Link href={`/u/${s.handle}`}>{s.name}</Link></p>{s.about && <p className="prose mute">{s.about}</p>}</section>
      </div>
    </main>
    <Footer />
  </>
}
