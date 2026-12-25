import Link from 'next/link'
import type { ReactNode } from 'react'
import { day, tashkent } from '@/lib/format'
import { query, RANGES, type Search } from '@/lib/desk'
import type { Bar } from './charts'
import { Icon, type IconName } from './icons'
import { Stage, type Thing } from './stage'

export const Head = ({ title, hint, back, children }: { title: ReactNode; hint?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) => (
  <header className="head"><div>{back && <Link href={back.href} className="crumb"><Icon name="left" size={16} />{back.label}</Link>}<h1>{title}</h1>{hint && <p className="mute">{hint}</p>}</div>
    {children && <div className="row">{children}</div>}</header>
)
/** Bo'sh sahifada belgi o'rniga mavzuga mos 3D buyum turadi. */
const THING: Partial<Record<IconName, Thing['shape']>> = { book: 'kitob', award: 'muhr', star: 'muhr', check: 'muhr', people: 'doppi', quiz: 'qalam', text: 'qalam', chart: 'galtak', wallet: 'piyola', send: 'galtak', ticket: 'top' }
export const Blank = ({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="blank">{THING[icon] ? <div className="blank-stage"><Stage things={[{ shape: THING[icon], palette: 'anor', seed: title, at: [0, 0], size: 1.9, turn: [.2, -.4, THING[icon] === 'qalam' ? -.6 : .06] }]} /></div> : <Icon name={icon} size={32} />}<h2>{title}</h2>{children && <p>{children}</p>}{action}</div>
)
export const Avatar = ({ name, big }: { name: string; big?: boolean }) => (
  <span className={`ava h${1 + [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5}${big ? ' big' : ''}`} aria-hidden>{name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()}</span>
)
export const Meter = ({ value, label = 'Oʻzlashtirish' }: { value: number; label?: string }) => (
  <span className="meter" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}><i style={{ width: `${value}%` }} /></span>
)
export function Delta({ now, before, days }: { now: number; before: number; days: number }) {
  if (!before) return <span className="delta">{now ? `Oldingi ${days} kunda boʻlmagan` : `Oxirgi ${days} kunda`}</span>
  const p = Math.round(((now - before) / before) * 100)
  return <span className="delta"><b className={p > 0 ? 'up' : ''}>{p > 0 ? '↑' : p < 0 ? '↓' : ''} {Math.abs(p)}%</b> oldingi {days} kunga nisbatan</span>
}
export const Range = ({ sp, value }: { sp: Search; value: number }) => (
  <nav className="seg" aria-label="Davr">{RANGES.map(([n, label]) => <Link key={n} href={query(sp, { kun: String(n) }) || '?'} replace scroll={false} aria-current={n === value ? 'true' : undefined}>{label}</Link>)}</nav>
)

/** 90 kunda haftalab, yilda oylab yig'iladi: ustunlar o'qiladigan qalinlikda qoladi. */
export function toBars(rows: { day: string; amount: number; sales: number }[]): Bar[] {
  const at = (d: string) => new Date(`${d}T12:00:00+05:00`)
  const make = (label: string, part: typeof rows): Bar => { const n = part.reduce((s, r) => s + r.sales, 0); return { label, value: part.reduce((s, r) => s + r.amount, 0), note: `${n} ta sotuv` } }
  if (rows.length <= 31) return rows.map(r => make(day(at(r.day)), [r]))
  if (rows.length <= 100) {
    const weeks: typeof rows[] = []
    for (let i = rows.length; i > 0; i -= 7) weeks.unshift(rows.slice(Math.max(0, i - 7), i))
    return weeks.map(w => make(`${day(at(w[0].day))} – ${day(at(w.at(-1)!.day))}`, w))
  }
  const months = Map.groupBy(rows, r => r.day.slice(0, 7))
  return [...months].map(([key, part]) => make(`${day(tashkent(at(`${key}-01`))).split('-')[1]} ${key.slice(0, 4)}`, part))
}
export const SOURCES: Record<string, string> = { '': 'Toʻgʻridan-toʻgʻri', telegram: 'Telegram', instagram: 'Instagram', youtube: 'YouTube', google: 'Google', facebook: 'Facebook', katalog: 'Ustozxona katalogi' }
