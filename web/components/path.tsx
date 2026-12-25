import Link from 'next/link'
import { adrasUrl } from '@/lib/adras'
import { day } from '@/lib/format'
import type { MyCourse } from '@/lib/core/cabinet'
import { Follow } from './follow'
import { Icon } from './icons'

const SHOW = 8
/** Kurs yo'li: o'tilgan darslar mato tanga bo'lib tiziladi, oxirida sertifikat turadi. */
export function CoursePath({ c }: { c: MyCourse }) {
  const all = c.plan.flatMap(m => m.lessons)
  if (!all.length) return null
  const cur = c.next ? all.findIndex(l => l.id === c.next!.id) : all.length
  const from = Math.max(0, Math.min(cur - 3, all.length - SHOW)), list = all.slice(from, from + SHOW), rest = all.length - from - list.length
  const n = list.length + 1, xy = (i: number) => [(i + .5) / n * 1000, 74 + Math.sin((i + from) * 1.25) * 30] as const
  const line = (a: number, b: number) => Array.from({ length: b - a }, (_, k) => { const [x, y] = xy(a + k), [u, v] = xy(a + k + 1), m = (x + u) / 2; return `${k ? '' : `M${x.toFixed(1)} ${y.toFixed(1)}`}C${m.toFixed(1)} ${y.toFixed(1)} ${m.toFixed(1)} ${v.toFixed(1)} ${u.toFixed(1)} ${v.toFixed(1)}` }).join('')
  const here = Math.min(Math.max(0, cur - from), n - 1), cloth = adrasUrl(c.school.palette, c.course.title)
  return <Follow><ol className="path" style={{ minWidth: n * 104 }}>
    <svg viewBox="0 0 1000 150" preserveAspectRatio="none" aria-hidden><path d={line(0, n - 1)} className="warp" />{here > 0 && <path d={line(0, here)} className="weft" />}</svg>
    {list.map((l, i) => {
      const done = c.finished.has(l.id), now = i + from === cur, at = c.dates.get(l.id), shut = !done && (c.locked.has(l.id) || !c.active || (now && !!c.next?.at)), [x, y] = xy(i)
      const inside = <><span className="coin" style={done ? { backgroundImage: `url("${cloth}")`, backgroundPosition: `${i * 23 % 100}% ${i * 41 % 100}%` } : undefined}><Icon name={done ? 'check' : shut ? 'lock' : now ? 'play' : l.quiz ? 'quiz' : 'book'} size={now && !shut ? 26 : 20} /></span><span className="cap">{l.title}{shut && at && <small>{day(at)}</small>}</span><span className="sr">{done ? ' tugagan' : shut ? ' yopiq' : now ? ' keyingi dars' : ''}</span></>
      return <li key={l.id} className={done ? 'done' : now && !shut ? 'now' : shut ? 'shut' : undefined} style={{ left: `${x / 10}%`, top: y }}>{shut ? <span className="node">{inside}</span> : <Link className="node" href={`/oqish/${c.course.slug}/${l.id}`}>{inside}</Link>}</li>
    })}
    <li className={`end${c.e.certificateCode ? ' done' : ''}`} style={{ left: `${xy(n - 1)[0] / 10}%`, top: xy(n - 1)[1] }}>{(() => { const inside = <><span className="coin"><Icon name="award" size={26} /></span><span className="cap">Sertifikat{rest > 0 && <small>yana {rest} ta darsdan keyin</small>}</span></>
      return c.e.certificateCode ? <Link className="node" href={`/sertifikat/${c.e.certificateCode}`}>{inside}</Link> : <span className="node">{inside}</span> })()}</li>
  </ol></Follow>
}
