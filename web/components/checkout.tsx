'use client'
import { useState } from 'react'
import { buy, checkPromo } from '@/app/actions'
import { showCard, som } from '@/lib/format'
import { Copy, FileDrop, Form } from './form'

/** Promokod summani shu yerda o'zgartiradi; yakuniy hisobni baribir server qiladi. */
export function Checkout({ courseId, tariff, card, holder, source }: { courseId: number; tariff: { id: number; price: number }; card: string; holder: string; source: string }) {
  const [typed, setTyped] = useState(''), [promo, setPromo] = useState<{ code: string; percent: number; amount: number } | null>(null)
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const amount = promo?.amount ?? tariff.price
  const apply = async () => {
    if (!typed.trim()) return
    setBusy(true); setError('')
    try { const r = await checkPromo(courseId, tariff.id, typed); if ('error' in r) setError(r.error); else setPromo(r) } catch { setError('Tekshirib boʻlmadi. Internetni tekshiring.') }
    setBusy(false)
  }
  return <div className="stack loose">
    <div className="panel stack">
      <div className="row between"><span>Toʻlanadigan summa</span><span className="row" style={{ alignItems: 'baseline' }}>{promo && <span className="old num">{som(tariff.price)}</span>}<span className="price big">{som(amount)}</span></span></div>
      {promo ? <p className="row between"><span className="tag ok">{promo.code}: −{promo.percent}%</span><button type="button" className="link small" onClick={() => { setPromo(null); setTyped('') }}>Olib tashlash</button></p>
        : <details className="fold" open={error ? true : undefined}><summary>Promokodim bor</summary><div className="row" style={{ marginTop: 12, flexWrap: 'nowrap' }}>
          <input className="in" value={typed} onChange={e => setTyped(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); apply() } }} aria-label="Promokod" autoComplete="off" autoCapitalize="characters" maxLength={20} style={{ textTransform: 'uppercase' }} />
          <button type="button" className="btn line" disabled={busy} onClick={apply}>Qoʻllash</button></div>
          {error && <p className="note bad" role="alert" style={{ marginTop: 10 }}>{error}</p>}</details>}
    </div>
    <Form action={buy.bind(null, courseId, tariff.id)} submit="Chekni yuborish" button="btn big">
      <input type="hidden" name="promo" value={promo?.code ?? ''} /><input type="hidden" name="source" value={source} />
      <ol className="steps">
        <li><div className="stack">
          <h3>Bank ilovangizdan aynan {som(amount)} oʻtkazing</h3>
          <div className="panel stack"><p className="card-no">{showCard(card)}</p><div className="row between"><span className="mute">{holder}</span><Copy text={card}>Raqamni nusxalash</Copy></div></div>
        </div></li>
        <li><div className="stack">
          <h3>Chekni yuklang</h3>
          <FileDrop name="receipt" access="receipt" accept="image/jpeg,image/png,image/webp,application/pdf" label="Chek rasmini tanlang" hint="JPG, PNG, WEBP yoki PDF, 8 MB gacha" />
          <p className="small mute">Chekda summa, sana va karta oxirgi raqamlari koʻrinsin. Uni faqat ustoz jamoasi koʻradi.</p>
        </div></li>
      </ol>
    </Form>
  </div>
}
