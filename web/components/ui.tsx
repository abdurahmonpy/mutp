import Link from 'next/link'
import { adrasSvg, weave } from '@/lib/adras'
import { currentUser, mySchool } from '@/lib/auth'
import { som } from '@/lib/format'

export function Cover({ fileId, seed, palette, alt = '' }: { fileId?: string | null; seed: string; palette: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={fileId ? `/f/${fileId}` : `/adras/${palette}/${encodeURIComponent(seed || 'ustozxona')}`} alt={alt} loading="lazy" />
}

export function Fringe({ seed, palette, className = '' }: { seed: string; palette: string; className?: string }) {
  return <div className={`cloth ${className}`} aria-hidden
    dangerouslySetInnerHTML={{ __html: adrasSvg(weave(seed, palette, { threads: 260, rows: 86, fringe: 13, scale: 1.5 }), true) }} />
}

export async function Header() {
  const user = await currentUser()
  const school = user ? await mySchool() : null
  return (
    <header className="top"><div className="page">
      <Link href="/" className="mark">Ustozxona</Link>
      <nav aria-label="Asosiy">
        <Link href="/kurslar">Kurslar</Link>
        {user ? <>
          {user.role === 'admin' ? <Link href="/admin">Boshqaruv</Link> : <Link href="/oqish" className={school ? 'wide-only' : undefined}>Oʻqishim</Link>}
          {school ? <Link href="/ustoz" className="btn sm">Maktabim</Link> : <Link href="/hisob">Hisobim</Link>}
        </> : <>
          <Link href="/kirish">Kirish</Link>
          <Link href="/maktab-ochish" className="btn sm wide-only">Maktab ochish</Link>
        </>}
      </nav>
    </div></header>
  )
}

export async function Footer() {
  const user = await currentUser()
  return (
    <footer className="foot"><div className="page row small">
      <span className="mark">Ustozxona</span>
      <Link href="/kurslar">Kurslar</Link>
      {user ? <Link href="/hisob">Hisob</Link> : <>
        <Link href="/maktab-ochish">Maktab ochish</Link>
        <Link href="/kirish">Kirish</Link>
      </>}
    </div></footer>
  )
}

export type CourseCardData = {
  slug: string; title: string; coverId: string | null; lessons: number; price: number | null; hasMore: boolean
  school: string; palette: string
}
export function CourseCard({ c, showSchool = true }: { c: CourseCardData; showSchool?: boolean }) {
  return (
    <Link href={`/k/${c.slug}`} className="course">
      <div className="cloth"><Cover fileId={c.coverId} seed={c.title} palette={c.palette} /></div>
      <div className="stack tight">
        <h3>{c.title}</h3>
        <p className="mute small">{showSchool && `${c.school} · `}{c.lessons} ta dars</p>
        {c.price !== null && <p className="price">{som(c.price)}{c.hasMore && <span className="mute small"> dan</span>}</p>}
      </div>
    </Link>
  )
}
