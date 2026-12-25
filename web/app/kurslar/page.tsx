import type { Metadata } from 'next'
import Link from 'next/link'
import { CourseCard, Footer, Header } from '@/components/ui'
import { Filters, Pick } from '@/components/desk'
import { param, query } from '@/lib/desk'
import { Stage } from '@/components/stage'
import { catalog, categories, SORTS } from '@/lib/queries'

export const metadata: Metadata = { title: 'Kurslar' }

const HUES = ['firuza', 'anor', 'zafaron', 'nil', 'binafsha']

export default async function Catalog({ searchParams }: PageProps<'/kurslar'>) {
  const sp = await searchParams
  const [q, category, level, price, sort] = ['q', 'yonalish', 'daraja', 'narx', 'tartib'].map(k => param(sp, k))
  const filtered = !!(q || category || level || price)
  const [courses, cats] = await Promise.all([catalog({ q, category, level, free: price === 'bepul', sort }), categories()])
  const to = (c: string) => `/kurslar${query(sp, { yonalish: c })}`
  // Har yo'nalish bozordagi bir top mato: bosilsa, shu yo'nalish ochiladi
  const rolls = cats.slice(0, 5).map((c, i, a) => ({ shape: 'top' as const, palette: HUES[i % HUES.length], seed: c, label: c, href: to(c === category ? '' : c), on: c === category,
    at: [a.length > 1 ? -.74 + 1.32 * i / (a.length - 1) : 0, -.5 - (i % 2) * .09] as [number, number], turn: [.24, 0, (i % 2 ? -.05 : .04)] as [number, number, number], size: a.length > 4 ? .92 : 1 }))
  return <>
    <main>
      <Header over />
      <section className="shelf"><Stage mode="stand" things={rolls} /><div className="page stack">
      <h1>{category || 'Nimani oʻrganamiz?'}</h1>
      <div><Filters action="/kurslar">
        <input className="in" type="search" name="q" defaultValue={q} placeholder="Kurs yoki maktab nomi" aria-label="Qidirish" />
        {category && <input type="hidden" name="yonalish" value={category} />}
        <Pick name="daraja" value={level} all="Hamma darajalar" options={['Boshlangʻich', 'Oʻrta', 'Yuqori'].map(l => [l, l])} />
        <Pick name="narx" value={price} all="Pullik va bepul" options={[['bepul', 'Faqat bepul']]} />
        <Pick name="tartib" value={sort} all="Yangilari oldin" options={Object.entries(SORTS).filter(([k]) => k !== 'yangi')} />
      </Filters></div></div></section>
      <div className="page">{cats.length > 1 && <nav className="chips" aria-label="Yoʻnalishlar" style={{ margin: '28px 0 32px' }}>
        {['', ...cats].map(c => <Link key={c} href={to(c)} aria-current={c === category ? 'page' : undefined}>{c || 'Hammasi'}</Link>)}
      </nav>}
      {courses.length
        ? <div className={`courses${!filtered && courses.length > 4 ? ' led' : ''}`}>{courses.map((c, i) => <CourseCard key={c.id} c={c} wide={!i && !filtered && courses.length > 4} />)}</div>
        : <div className="empty"><p>{filtered ? 'Bu soʻrovga mos kurs topilmadi.' : 'Hali kurs joylanmagan.'}</p>
          {filtered ? <Link href="/kurslar" className="btn line">Hamma kurslar</Link> : <Link href="/maktab-ochish" className="btn">Birinchi kursni joylash</Link>}</div>}</div>
    </main>
    <Footer />
  </>
}
