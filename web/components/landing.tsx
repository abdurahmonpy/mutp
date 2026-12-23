'use client'
import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { adrasSvg, palette as colorsOf, PALETTES, weave } from '@/lib/adras'
import { slugify } from '@/lib/format'
import { grade, publicQuestion, type Question } from '@/lib/quiz'
import { Quiz } from './quiz'
import { Silk } from './silk'

const html = (seed: string, palette: string, opts: Parameters<typeof weave>[2]) => ({ __html: adrasSvg(weave(seed, palette, opts), !!opts?.fringe) })
const vars = (key: string) => { const p = colorsOf(key); return { '--main': p.main, '--deep': p.deep } as CSSProperties }
const SAMPLE_NAME = 'Dilnoza English'

/** Maktab nomini yozgan sari uning ipagi qayta to'qiladi, pastda esa shu maktabning sahifasi yig'iladi. */
export function SchoolMaker({ host, children }: { host: string; children?: ReactNode }) {
  const [name, setName] = useState('')
  const [palette, setPalette] = useState('anor')
  const shown = useDeferredValue(name.trim()) || SAMPLE_NAME
  // Har harfda emas, yozish to'xtaganda qayta to'qiladi
  const [seed, setSeed] = useState(SAMPLE_NAME)
  useEffect(() => { const t = setTimeout(() => setSeed(shown), 350); return () => clearTimeout(t) }, [shown])
  return <div style={vars(palette)}>
    <section className="opening">
      <Silk mode="bolt" seed={seed} palette={palette} />
      <div className="page">
        <h1>Oʻz onlayn maktabingizni oching</h1>
        <form className="ask" action="/maktab-ochish">
          <p className="lead">Kurs joylang, havolasini kanalingizga tashlang. Oʻquvchi pulni toʻgʻridan-toʻgʻri sizning kartangizga oʻtkazadi.</p>
          <div className="join">
            <input name="nom" value={name} onChange={e => setName(e.target.value)} maxLength={40} aria-label="Maktabingiz nomi" placeholder="Maktabingiz nomi" autoComplete="off" />
            <input type="hidden" name="rang" value={palette} />
            <button className="btn">Maktab ochish</button>
          </div>
          <div className="dyes" role="group" aria-label="Maktab rangi">
            {Object.entries(PALETTES).map(([key, p]) => <button key={key} type="button" title={p.name} aria-label={p.name} aria-pressed={key === palette} onClick={() => setPalette(key)} style={{ background: p.main }} />)}
            <label className="add" title="Oʻz rangingiz"><input type="color" aria-label="Oʻz rangingiz" value={palette.startsWith('x-') ? `#${palette.slice(2)}` : '#2f9e5b'} onChange={e => setPalette(`x-${e.target.value.slice(1)}`)} /></label>
          </div>
          <p className="small">Nomini yozing yoki rangini tanlang: ipak sizning maktabingiznikiga aylanadi.</p>
        </form>
      </div>
    </section>
    <Assembly name={shown} seed={seed} palette={palette} host={host} />
    {children}
  </div>
}

function Assembly({ name, seed, palette, host }: { name: string; seed: string; palette: string; host: string }) {
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = box.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const run = () => { raf = 0; const b = el.getBoundingClientRect(), k = -b.top / (b.height - innerHeight); const p = Math.max(0, Math.min(1, (k - .08) / .72)); el.style.setProperty('--p', (p * p * (3 - 2 * p)).toFixed(4)) }
    const ask = () => { raf ||= requestAnimationFrame(run) }
    run(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf) }
  }, [])
  const top = useMemo(() => html(seed, palette, { threads: 130, rows: 80, scale: 1.4 }), [seed, palette])
  const covers = useMemo(() => [1, 2, 3].map(n => html(`${seed} ${n}`, palette, { threads: 90, rows: 68, scale: 1.2 })), [seed, palette])
  const layer = (n: number) => ({ '--n': n }) as CSSProperties
  return <section className="build" ref={box}><div><div className="page">
    <div className="say">
      <h2>Sahifani boʻlimlardan oʻzingiz yigʻasiz</h2>
      <p className="lead mute">12 xil boʻlim bor. Joyini almashtiring, yashiring, rasmingizni qoʻying, yangi sahifa oching. Natija shu zahoti koʻrinadi.</p>
      <p className="mute">{host}/u/<b style={{ color: 'var(--main)' }}>{slugify(name) || 'maktab'}</b></p>
    </div>
    <div className="scene" aria-hidden><div className="sheets">
      <div className="sh-top" style={layer(4)}><div className="cloth" dangerouslySetInnerHTML={top} /><p className="display">{name}</p></div>
      <div className="sh-three" style={layer(3)}>{covers.map((c, i) => <div key={i}><div className="cloth" dangerouslySetInnerHTML={c} />{i + 1}-kurs</div>)}</div>
      <div className="sh-text" style={layer(2)}><strong>Ustoz haqida</strong><span className="mute">Oʻn yildan beri dars beraman. Har darsdan keyin yozma ish, har ishga izoh.</span></div>
      <div className="sh-text" style={layer(1)}><strong>Oʻquvchilar fikri</strong><span className="mute">“Birinchi marta chalkashtirmasdan tushundim.”</span></div>
      <div className="sh-end" style={layer(0)}>Bugun boshlang<span>Yozilish</span></div>
    </div></div>
  </div></div></section>
}

/** Chek tasdiqlash namunasi: tugmasi ishlaydi. */
export function MoneyDemo() {
  const [paid, setPaid] = useState(false)
  const cloth = useMemo(() => html('karta', 'anor', { threads: 150, rows: 95, scale: 1.4 }), [])
  return <div className="desk3d" data-paid={paid || undefined}>
    <div className="plastic" aria-hidden><div className="cloth" dangerouslySetInnerHTML={cloth} /><p className="amt">{paid ? '+450 000 soʻm' : 'Ustozning kartasi'}</p><p className="no">•••• •••• •••• 4417</p><p className="who">DILNOZA RAHIMOVA</p></div>
    <div className="slip" role="group" aria-label="Namuna: ustoz kabinetidagi chek">
      <div className="row between"><strong>Yangi chek</strong><span className={paid ? 'tag ok' : 'tag warn'}>{paid ? 'Tasdiqlandi' : 'Tekshirishni kutmoqda'}</span></div>
      <div><p>Madina Karimova</p><p className="mute small">Grammatika asoslari, “Ustoz bilan” tarifi</p></div>
      <span className="price big">450 000 soʻm</span>
      {paid ? <div className="row between"><p aria-live="polite">Madinaga kurs ochildi</p><button type="button" className="link small" onClick={() => setPaid(false)}>Qaytadan koʻrish</button></div>
        : <div><button type="button" className="btn" onClick={() => setPaid(true)}>Pul tushdi, tasdiqlash</button></div>}
    </div>
  </div>
}

const LESSONS = 8
export function LoomDemo() {
  const [done, setDone] = useState(3)
  return <section className="weaving" style={vars('nil')}>
    <div className="page"><h2>Oʻquvchi har darsda bir parcha mato toʻqiydi</h2><p className="lead">Kabinetida nechta dars qolgani, haftalik maqsadi va konspektlari turadi. Kurs tugaganda mato ham bitadi va sertifikat beriladi.</p></div>
    <div className="loombox"><Silk mode="loom" seed="Madina" palette="nil" woven={done / LESSONS} /></div>
    <div className="page" style={{ alignItems: 'center' }}>
      <div className="pegs" role="group" aria-label="Darslarni tugatib koʻring">{Array.from({ length: LESSONS }, (_, i) => <button key={i} type="button" aria-pressed={i < done} aria-label={`${i + 1}-dars`} onClick={() => setDone(i + 1 === done ? i : i + 1)}>{i + 1}</button>)}</div>
      <p aria-live="polite">{LESSONS} darsdan {done} tasi tugadi. Raqamlarni bosib koʻring.</p>
    </div>
  </section>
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
