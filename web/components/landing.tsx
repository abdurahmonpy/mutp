'use client'
import { useDeferredValue, useMemo, useState } from 'react'
import { adrasSvg, PALETTES, weave, type PaletteKey } from '@/lib/adras'
import { slugify } from '@/lib/format'
import { grade, publicQuestion, type Question } from '@/lib/quiz'
import { Quiz } from './quiz'

const html = (seed: string, palette: string, opts: Parameters<typeof weave>[2]) => ({ __html: adrasSvg(weave(seed, palette, opts), !!opts?.fringe) })

/** Maktab nomini yozgan sari uning matosi va sahifasi shu yerda paydo bo'ladi. */
export function SchoolMaker({ host }: { host: string }) {
  const [name, setName] = useState('')
  const [palette, setPalette] = useState<PaletteKey>('anor')
  const shown = useDeferredValue(name.trim()) || 'Dilnoza English'
  const cloth = useMemo(() => html(shown, palette, { threads: 240, rows: 118, fringe: 12, scale: 1.9 }), [shown, palette])
  const logo = useMemo(() => html(shown, palette, { threads: 34, rows: 34, scale: 1 }), [shown, palette])
  const covers = useMemo(() => [1, 2, 3].map(n => html(`${shown} ${n}`, palette, { threads: 110, rows: 84, scale: 1.2 })), [shown, palette])
  return <>
    <section className="page hero">
      <h1>Oʻz onlayn maktabingizni oching</h1>
      <form className="hero-form" action="/maktab-ochish">
        <p className="lead">Kurs joylang, havolasini kanalingizga tashlang. Oʻquvchi pulni toʻgʻridan-toʻgʻri sizning kartangizga oʻtkazadi.</p>
        <div className="join">
          <input name="nom" value={name} onChange={e => setName(e.target.value)} maxLength={40} aria-label="Maktabingiz nomi" placeholder="Maktabingiz nomi" autoComplete="off" />
          <input type="hidden" name="rang" value={palette} />
          <button className="btn">Maktab ochish</button>
        </div>
        <p className="small mute">Nomini yozib koʻring: pastda maktabingizning adrasi toʻqiladi.</p>
      </form>
    </section>
    <section className="stage" aria-label="Maktab sahifasi namunasi">
      <div className="cloth weave" aria-hidden dangerouslySetInnerHTML={cloth} />
      <div className="page"><div className="window">
        <div className="bar">{host}/u/<b>{slugify(shown) || 'maktab'}</b></div>
        <div className="in-page">
          <div className="row" style={{ flexWrap: 'nowrap', gap: 18 }}>
            <div className="logo" aria-hidden dangerouslySetInnerHTML={logo} />
            <p className="display" style={{ fontSize: 'clamp(1.6rem, 4.6vw, 3.1rem)', overflowWrap: 'anywhere' }}>{shown}</p>
          </div>
          <div className="row between">
            <span className="mute">Maktabingiz rangini tanlang</span>
            <div className="row" role="group" aria-label="Rang">
              {Object.entries(PALETTES).map(([key, p]) => (
                <button key={key} type="button" title={p.name} aria-label={p.name} aria-pressed={key === palette} onClick={() => setPalette(key as PaletteKey)}
                  style={{ width: 34, height: 34, borderRadius: 4, background: `linear-gradient(90deg, ${p.colors[0]} 0 50%, ${p.colors[2]} 50% 75%, ${p.colors[3]} 75%)`, outline: key === palette ? '2px solid var(--ink)' : undefined, outlineOffset: 3 }} />
              ))}
            </div>
          </div>
          <div className="trio">{covers.map((c, i) => <div key={i} className="small"><div className="cloth" aria-hidden dangerouslySetInnerHTML={c} />{i + 1}-kursingiz</div>)}</div>
        </div>
      </div></div>
    </section>
  </>
}

const SAMPLE: Question[] = [
  { id: 'q1', kind: 'match', text: 'Soʻzlarni tarjimasi bilan moslang', options: [{ id: 'a', text: 'pomegranate', pair: 'anor' }, { id: 'b', text: 'apricot', pair: 'oʻrik' }, { id: 'c', text: 'quince', pair: 'behi' }] },
  { id: 'q2', kind: 'blank', text: 'She ___ to school every day.', options: [{ id: 'd', text: 'goes|walks' }] },
]
export function SampleQuiz() {
  return <Quiz questions={SAMPLE.map(publicQuestion)} submit={async a => {
    const r = grade(SAMPLE, a)
    return { results: r.results, passed: r.correct === r.total, summary: <p className={`note ${r.correct === r.total ? 'ok' : 'warn'}`}>{r.total} tadan {r.correct} tasi toʻgʻri.</p> }
  }} />
}
