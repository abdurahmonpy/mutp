import type { Metadata } from 'next'
import Link from 'next/link'
import { CourseCard, Footer, Header } from '@/components/ui'
import { catalog, categories } from '@/lib/queries'

export const metadata: Metadata = { title: 'Kurslar' }

export default async function Catalog({ searchParams }: PageProps<'/kurslar'>) {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : ''
  const category = typeof sp.yonalish === 'string' ? sp.yonalish : ''
  const [courses, cats] = await Promise.all([catalog({ q, category }), categories()])
  const to = (c: string) => `/kurslar?${new URLSearchParams({ ...(q && { q }), ...(c && { yonalish: c }) })}`
  return <>
    <Header />
    <main className="page" style={{ paddingTop: 'clamp(32px, 5vw, 64px)' }}>
      <h1>Kurslar</h1>
      <form className="filters" role="search">
        <input className="in" type="search" name="q" defaultValue={q} placeholder="Kurs yoki maktab nomi" aria-label="Qidirish" />
        {category && <input type="hidden" name="yonalish" value={category} />}
        <button className="btn line">Qidirish</button>
      </form>
      {cats.length > 1 && <nav className="chips" aria-label="Yoʻnalishlar" style={{ marginBottom: 32 }}>
        {['', ...cats].map(c => <Link key={c} href={to(c)} aria-current={c === category ? 'page' : undefined}>{c || 'Hammasi'}</Link>)}
      </nav>}
      {courses.length
        ? <div className="courses">{courses.map(c => <CourseCard key={c.id} c={c} />)}</div>
        : <div className="empty"><p>{q || category ? 'Bu soʻrovga mos kurs topilmadi.' : 'Hali kurs joylanmagan.'}</p>
          {q || category ? <Link href="/kurslar" className="btn line">Hamma kurslar</Link> : <Link href="/maktab-ochish" className="btn">Birinchi kursni joylash</Link>}</div>}
    </main>
    <Footer />
  </>
}
