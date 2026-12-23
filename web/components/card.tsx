import Link from 'next/link'
import { palette } from '@/lib/adras'
import { som } from '@/lib/format'
import { Icon } from './icons'

/** Serverda ham, muharrirning jonli ko'rinishida ham ishlaydigan bo'laklar. */
export function Cover({ fileId, seed, palette, alt = '' }: { fileId?: string | null; seed: string; palette: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={fileId ? `/f/${fileId}` : `/adras/${palette}/${encodeURIComponent(seed || 'ustozxona')}`} alt={alt} loading={fileId ? 'lazy' : undefined} />
}

/** Sahifaning shu qismini maktab rangiga o'tkazadi. */
export const tint = (key: string) => { const p = palette(key); return { '--main': p.main, '--deep': p.deep } as React.CSSProperties }

export type CourseCardData = {
  slug: string; title: string; coverId: string | null; lessons: number; price: number | null; hasMore: boolean
  school: string; palette: string; score?: number | null
}
export function CourseCard({ c, showSchool = true }: { c: CourseCardData; showSchool?: boolean }) {
  return (
    <Link href={`/k/${c.slug}`} className="course" data-tilt style={tint(c.palette)}>
      <div className="cloth"><Cover fileId={c.coverId} seed={c.title} palette={c.palette} /></div>
      <div className="stack tight">
        <h3>{c.title}</h3>
        <p className="mute small">{showSchool && `${c.school} · `}{c.lessons} ta dars{!!c.score && <span className="score"><Icon name="star" size={14} /><span className="sr">Baho: </span>{c.score.toFixed(1)}</span>}</p>
        {c.price !== null && <p className="price">{som(c.price)}{c.hasMore && <span className="mute small"> dan</span>}</p>}
      </div>
    </Link>
  )
}
