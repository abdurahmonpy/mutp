'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react'
import { moveLesson, moveModule, rejectOrder, renameModule } from '@/app/ustoz/actions'
import { PALETTES } from '@/lib/adras'
import { Form } from './form'
import { Arrow, Cross } from './quiz'

export function SideNav({ queue }: { queue: number }) {
  const path = usePathname()
  const items = [['/ustoz', 'Bugun'], ['/ustoz/kurslar', 'Kurslar'], ['/ustoz/oquvchilar', 'Oʻquvchilar'], ['/ustoz/sotuvlar', 'Sotuvlar'], ['/ustoz/maktab', 'Maktab']]
  return <nav aria-label="Ustoz kabineti">{items.map(([href, label]) => (
    <Link key={href} href={href} aria-current={(href === '/ustoz' ? path === href : path.startsWith(href)) ? 'page' : undefined}>
      {label}{href === '/ustoz' && queue > 0 && <span className="count" aria-label={`${queue} ta ish kutmoqda`}>{queue}</span>}</Link>))}</nav>
}

export function RejectOrder({ id, student }: { id: number; student: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  return <>
    <button className="btn line sm" onClick={() => ref.current?.showModal()}>Rad etish</button>
    <dialog ref={ref} aria-label="Chekni rad etish">
      <Form action={rejectOrder.bind(null, id)} submit="Chekni rad etish" onDone={() => ref.current?.close()}>
        <h3>{student} yuborgan chek</h3>
        <label className="field"><span>Nega rad etyapsiz?</span><textarea className="in" name="reason" required maxLength={200} placeholder="Masalan: summa 50 000 soʻmga kam" /><small className="small">Oʻquvchi shu matnni koʻradi</small></label>
      </Form>
      <button className="link" style={{ marginTop: 14 }} onClick={() => ref.current?.close()}>Bekor qilish</button>
    </dialog>
  </>
}

export function ModuleTitle({ id, title }: { id: number; title: string }) {
  return <input className="ghost" defaultValue={title} aria-label="Modul nomi" maxLength={200}
    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
    onBlur={e => { const v = e.target.value.trim(); if (!v) e.target.value = title; else if (v !== title) renameModule(id, v) }} />
}
export function Move({ kind, id, name, first, last }: { kind: 'module' | 'lesson'; id: number; name: string; first: boolean; last: boolean }) {
  const [busy, start] = useTransition()
  const go = (by: -1 | 1) => start(() => (kind === 'module' ? moveModule : moveLesson)(id, by))
  return <>
    <button className="icon" disabled={first || busy} aria-label={`${name}: yuqoriga`} onClick={() => go(-1)}><Arrow up /></button>
    <button className="icon" disabled={last || busy} aria-label={`${name}: pastga`} onClick={() => go(1)}><Arrow /></button>
  </>
}

export function PalettePicker({ value, name }: { value: string; name: string }) {
  return <fieldset className="stack tight"><legend className="label" style={{ marginBottom: 10 }}>Adras rangi</legend>
    <div className="swatches">{Object.entries(PALETTES).map(([key, p]) => <label key={key}>
      <input type="radio" name="palette" value={key} defaultChecked={key === value} />
      <span className="cloth"><img src={`/adras/${key}/${encodeURIComponent(name)}`} alt="" /></span><span className="small">{p.name}</span></label>)}</div></fieldset>
}

type Row = { id?: number; name: string; price: string; oldPrice: string; description: string }
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 10)
const spaced = (v: string) => v.replace(/\B(?=(\d{3})+$)/g, ' ')

export function TariffEditor({ initial }: { initial: { id: number; name: string; price: number; oldPrice: number | null; description: string }[] }) {
  const [rows, setRows] = useState<Row[]>(initial.length
    ? initial.map(t => ({ ...t, price: String(t.price), oldPrice: t.oldPrice ? String(t.oldPrice) : '' }))
    : [{ name: 'Asosiy', price: '', oldPrice: '', description: '' }])
  const edit = (i: number, patch: Partial<Row>) => setRows(r => r.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  return <div className="stack">
    <input type="hidden" name="tariffs" value={JSON.stringify(rows.map(r => ({ ...r, price: r.price === '' ? NaN : Number(r.price), oldPrice: r.oldPrice ? Number(r.oldPrice) : null })))} />
    {rows.map((r, i) => <div key={i} className="panel stack">
      <div className="grid2">
        <label className="field"><span>Tarif nomi</span><input className="in" value={r.name} maxLength={40} onChange={e => edit(i, { name: e.target.value })} /></label>
        <label className="field"><span>Narxi, soʻm</span><input className="in num" inputMode="numeric" value={spaced(r.price)} onChange={e => edit(i, { price: digits(e.target.value) })} placeholder="0 yozsangiz, bepul" /></label>
      </div>
      <label className="field"><span>Nimalar kiradi</span><input className="in" value={r.description} maxLength={300} onChange={e => edit(i, { description: e.target.value })} placeholder="Masalan: darslar va ustoz bilan haftalik suhbat" /></label>
      <div className="row between" style={{ alignItems: 'end' }}>
        <label className="field"><span>Eski narxi (ixtiyoriy)</span><input className="in num" inputMode="numeric" value={spaced(r.oldPrice)} onChange={e => edit(i, { oldPrice: digits(e.target.value) })} /></label>
        {rows.length > 1 && <button type="button" className="link bad" onClick={() => setRows(x => x.filter((_, k) => k !== i))}>Tarifni olib tashlash</button>}
      </div>
    </div>)}
    {rows.length < 4 && <div><button type="button" className="btn line sm" onClick={() => setRows(r => [...r, { name: '', price: '', oldPrice: '', description: '' }])}>Yana tarif qoʻshish</button></div>}
  </div>
}

export function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className="icon" aria-label={label} title={label} onClick={onClick}><Cross /></button>
}
export function useUnsaved(dirty: boolean) {
  const router = useRouter()
  useEffect(() => {
    if (!dirty) return
    const stop = (e: BeforeUnloadEvent) => e.preventDefault()
    // Sayt ichidagi havolalar sahifani qayta yuklamaydi, ularni alohida ushlaymiz
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="/"]')
      if (a && !a.hasAttribute('target') && !confirm('Oʻzgarishlar saqlanmagan. Sahifadan chiqasizmi?')) { e.preventDefault(); e.stopPropagation() }
    }
    window.addEventListener('beforeunload', stop); document.addEventListener('click', click, true)
    return () => { window.removeEventListener('beforeunload', stop); document.removeEventListener('click', click, true) }
  }, [dirty, router])
}
export const Section = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) =>
  <section className="stack"><div className="stack tight"><h2>{title}</h2>{hint && <p className="mute">{hint}</p>}</div>{children}</section>
