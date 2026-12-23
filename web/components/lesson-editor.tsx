'use client'
import { useState } from 'react'
import { saveLesson } from '@/app/ustoz/actions'
import { BLOCKS, type Block } from '@/lib/blocks'
import { byTeacher, KINDS, newId, type Kind, type Option, type Question } from '@/lib/quiz'
import { uploadFile } from './form'
import { Icon, type IconName } from './icons'
import { Remove, Section, useUnsaved } from './teacher'

type Keyed<T> = T & { key: string }
type Draft = { title: string; blocks: Keyed<Block>[]; questions: Question[]; passPercent: number; maxAttempts: number; freePreview: boolean; openAfterDays: number }

const swap = <T,>(list: T[], i: number, by: number) => { const next = [...list];[next[i], next[i + by]] = [next[i + by], next[i]]; return next }
const ICONS: Record<Block['type'], IconName> = { heading: 'heading', text: 'text', video: 'play', audio: 'sound', image: 'image', file: 'file', button: 'link' }
const HINTS: Partial<Record<Kind, string>> = {
  short: 'Toʻgʻri deb olinadigan har bir yozilishni alohida qatorga yozing.',
  order: 'Toʻgʻri tartibda yozing. Oʻquvchiga aralashtirib koʻrsatiladi.',
  match: 'Har bir qatorga juftini yozing.',
  blank: 'Savolda boʻsh joyni ___ bilan belgilang, javoblarini shu tartibda yozing. Bir nechta toʻgʻri javobni | bilan ajrating.',
  long: 'Buni tizim tekshirmaydi: javob “Tekshirish” boʻlimiga keladi va uni siz baholaysiz.',
  file: 'Oʻquvchi rasm, hujjat, audio yoki video yuklaydi. Uni “Tekshirish” boʻlimida ochib baholaysiz.',
}
const ACCEPT: Partial<Record<Block['type'], string>> = {
  video: 'video/mp4,video/webm', audio: 'audio/*', image: 'image/jpeg,image/png,image/webp,image/gif',
  file: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt,.jpg,.png',
}

export function LessonEditor({ id, courseId, initial }: { id: number; courseId: number; initial: Omit<Draft, 'blocks'> & { blocks: Block[] } }) {
  const [d, setDraft] = useState<Draft>(() => ({ ...initial, blocks: initial.blocks.map((b, i) => ({ ...b, key: `s${i}` })) }))
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ error?: string; ok?: string }>({})
  useUnsaved(dirty)
  const set = (patch: Partial<Draft>) => { setDraft(x => ({ ...x, ...patch })); setDirty(true); setMsg({}) }
  const setBlock = (key: string, patch: object) => { setDraft(x => ({ ...x, blocks: x.blocks.map(b => (b.key === key ? { ...b, ...patch } as Keyed<Block> : b)) })); setDirty(true); setMsg({}) }
  const setQ = (qid: string, patch: Partial<Question>) => set({ questions: d.questions.map(q => (q.id === qid ? { ...q, ...patch } : q)) })

  async function save() {
    setBusy(true)
    try {
      const r = await saveLesson(id, { ...d, blocks: d.blocks.map(({ key, ...b }) => b) })
      setMsg(r ?? {})
      if (r?.ok) setDirty(false)
    } catch { setMsg({ error: 'Saqlanmadi. Internetni tekshirib, qayta urining.' }) }
    setBusy(false)
  }

  return <div className="ledit"><div>
    <input className="title-in" value={d.title} onChange={e => set({ title: e.target.value })} aria-label="Dars nomi" placeholder="Dars nomi" maxLength={200} />

    <Section title="Mazmuni" hint={d.blocks.length ? undefined : 'Dars bloklardan yigʻiladi. Birinchisini qoʻshing.'}>
      <div>
        {d.blocks.map((b, i) => <div key={b.key} className="block">
          <div className="stack"><span className="small mute row" style={{ gap: 7 }}><Icon name={ICONS[b.type]} size={16} />{BLOCKS[b.type]}</span><BlockField b={b} courseId={courseId} set={p => setBlock(b.key, p)} /></div>
          <div className="tools">
            <button type="button" className="icon" disabled={!i} aria-label="Blokni yuqoriga" onClick={() => set({ blocks: swap(d.blocks, i, -1) })}><Icon name="up" size={18} /></button>
            <button type="button" className="icon" disabled={i === d.blocks.length - 1} aria-label="Blokni pastga" onClick={() => set({ blocks: swap(d.blocks, i, 1) })}><Icon name="down" size={18} /></button>
            <Remove label="Blokni olib tashlash" onClick={() => set({ blocks: d.blocks.filter(x => x.key !== b.key) })} />
          </div>
        </div>)}
        <div className="adders">{(Object.keys(BLOCKS) as Block['type'][]).map(type => <button key={type} type="button" className="btn line sm"
          onClick={() => set({ blocks: [...d.blocks, { type, text: '', url: '', key: newId() } as Keyed<Block>] })}><Icon name={ICONS[type]} size={17} />{BLOCKS[type]}</button>)}</div>
      </div>
    </Section>

    <Section title="Test" hint={d.questions.length ? undefined : 'Savol qoʻshsangiz, dars faqat testdan oʻtganda tugaydi.'}>
      {d.questions.map((q, i) => <div key={q.id} className="qcard stack">
        <div className="row between">
          <label className="row"><strong className="num">{i + 1}.</strong><span className="sr">Savol turi</span>
            <select className="in" style={{ width: 'auto' }} value={q.kind} onChange={e => {
              const kind = e.target.value as Kind
              setQ(q.id, { kind, options: byTeacher(kind) ? [] : kind === 'single' ? q.options.map((o, k) => ({ ...o, correct: k === q.options.findIndex(x => x.correct) })) : q.options.length ? q.options : [blank()] })
            }}>{Object.entries(KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select></label>
          <div className="row" style={{ gap: 0 }}>
            <button type="button" className="icon" disabled={!i} aria-label="Savolni yuqoriga" onClick={() => set({ questions: swap(d.questions, i, -1) })}><Icon name="up" size={18} /></button>
            <button type="button" className="icon" disabled={i === d.questions.length - 1} aria-label="Savolni pastga" onClick={() => set({ questions: swap(d.questions, i, 1) })}><Icon name="down" size={18} /></button>
            <Remove label="Savolni oʻchirish" onClick={() => set({ questions: d.questions.filter(x => x.id !== q.id) })} />
          </div>
        </div>
        <textarea className="in" style={{ minHeight: 64 }} value={q.text} onChange={e => setQ(q.id, { text: e.target.value })} aria-label="Savol matni" placeholder={q.kind === 'blank' ? 'She ___ to school every day.' : 'Savolni yozing'} />
        {HINTS[q.kind] && <p className="small mute">{HINTS[q.kind]}</p>}
        <OptionRows q={q} set={options => setQ(q.id, { options })} />
      </div>)}
      <div><button type="button" className="btn line" onClick={() => set({ questions: [...d.questions, { id: newId(), kind: 'single', text: '', options: [blank(), blank()] }] })}>Savol qoʻshish</button></div>
    </Section>

    <div className="savebar">
      <p role="status" className={msg.error ? 'verdict bad' : 'mute'}>{msg.error ?? (dirty ? 'Saqlanmagan oʻzgarish bor' : msg.ok ?? 'Hammasi saqlangan')}</p>
      <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? 'Saqlanmoqda' : 'Darsni saqlash'}</button>
    </div>
  </div>
  <aside>
    <Section title="Ochilishi">
      <label className="check"><input type="checkbox" checked={d.freePreview} onChange={e => set({ freePreview: e.target.checked })} />
        <span>Bepul koʻrish darsi<br /><span className="small mute">Kursni olmaganlar ham ochib koʻradi</span></span></label>
      <label className="field"><span>Necha kundan keyin ochilsin</span><input className="in num" type="number" min={0} max={365} value={d.openAfterDays} onChange={e => set({ openAfterDays: e.target.valueAsNumber || 0 })} /><small className="small">Yozilgan yoki guruh boshlangan kundan. 0 boʻlsa, darhol.</small></label>
    </Section>
    {d.questions.length > 0 && <Section title="Test qoidalari">
      <label className="field"><span>Oʻtish uchun, %</span><input className="in num" type="number" min={1} max={100} value={d.passPercent} onChange={e => set({ passPercent: e.target.valueAsNumber || 0 })} /></label>
      <label className="field"><span>Urinishlar soni</span><input className="in num" type="number" min={0} max={20} value={d.maxAttempts} onChange={e => set({ maxAttempts: e.target.valueAsNumber || 0 })} /><small className="small">0 boʻlsa, cheklanmaydi</small></label>
    </Section>}
  </aside></div>
}

const blank = (): Option => ({ id: newId(), text: '', correct: false, pair: '' })

function OptionRows({ q, set }: { q: Question; set: (o: Option[]) => void }) {
  if (byTeacher(q.kind)) return null
  const choice = q.kind === 'single' || q.kind === 'multiple'
  const edit = (id: string, patch: Partial<Option>) => set(q.options.map(o => (o.id === id ? { ...o, ...patch } : o)))
  return <div className="stack" style={{ gap: 10 }}>
    {q.options.map((o, i) => <div key={o.id} className="opt">
      {choice ? <input type={q.kind === 'single' ? 'radio' : 'checkbox'} name={`right-${q.id}`} checked={!!o.correct} aria-label={`${i + 1}-variant toʻgʻri`} title="Toʻgʻri javob"
        onChange={e => (q.kind === 'single' ? set(q.options.map(x => ({ ...x, correct: x.id === o.id }))) : edit(o.id, { correct: e.target.checked }))} />
        : (q.kind === 'order' || q.kind === 'blank') && <span className="num mute">{i + 1}</span>}
      <input className="in" value={o.text} maxLength={300} onChange={e => edit(o.id, { text: e.target.value })} aria-label={`${i + 1}-qator`} placeholder={choice ? 'Variant' : q.kind === 'match' ? 'Soʻz' : 'Javob'} />
      {q.kind === 'match' && <input className="in" value={o.pair ?? ''} maxLength={300} onChange={e => edit(o.id, { pair: e.target.value })} aria-label={`${i + 1}-qator jufti`} placeholder="Jufti" />}
      <Remove label={`${i + 1}-qatorni olib tashlash`} onClick={() => set(q.options.filter(x => x.id !== o.id))} />
    </div>)}
    {q.options.length < 12 && <div><button type="button" className="link small" onClick={() => set([...q.options, blank()])}>Qator qoʻshish</button></div>}
    {choice && <p className="small mute">Toʻgʻri variantni chap tomonidan belgilang.</p>}
  </div>
}

function BlockField({ b, courseId, set }: { b: Block; courseId: number; set: (p: object) => void }) {
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  if (b.type === 'heading' || b.type === 'text') return b.type === 'heading'
    ? <input className="in" style={{ fontWeight: 600 }} value={b.text} onChange={e => set({ text: e.target.value })} aria-label="Sarlavha" placeholder="Sarlavha" />
    : <><textarea className="in" value={b.text} onChange={e => set({ text: e.target.value })} aria-label="Matn" placeholder="Matnni yozing" /><p className="small mute">**qalin**, *qiya*, qator boshida “- ” boʻlsa roʻyxat</p></>
  const own = b.url.startsWith('/f/')
  return <>
    {(b.type === 'file' || b.type === 'button') && <input className="in" value={b.text} onChange={e => set({ text: e.target.value })} aria-label="Yozuv" placeholder={b.type === 'file' ? 'Fayl nomi' : 'Tugma yozuvi'} maxLength={100} />}
    {b.type === 'image' && b.url && <img src={b.url} alt="" style={{ maxHeight: 220, width: 'auto', borderRadius: 4 }} />}
    {own ? <p className="row"><span className="tag ok">Fayl yuklangan</span><button type="button" className="link small" onClick={() => set({ url: '' })}>Almashtirish</button></p> : <>
      <input className="in" type="url" value={b.url} onChange={e => set({ url: e.target.value })} aria-label="Havola" placeholder={b.type === 'video' ? 'YouTube yoki Vimeo havolasi' : 'https://'} />
      {ACCEPT[b.type] && <label className="btn line sm" style={{ justifySelf: 'start' }}>{progress === null ? 'Yoki fayl yuklash' : `Yuklanmoqda: ${Math.round(progress * 100)}%`}
        <input type="file" className="sr" accept={ACCEPT[b.type]} disabled={progress !== null} onChange={async e => {
          const f = e.target.files?.[0]
          if (!f) return
          setError(''); setProgress(0)
          try { const r = await uploadFile(f, { access: 'course', course: String(courseId) }, setProgress); set({ url: r.url, ...('text' in b && !b.text ? { text: f.name } : {}) }) } catch (x) { setError((x as Error).message) }
          setProgress(null)
        }} /></label>}
    </>}
    {error && <p className="note bad" role="alert">{error}</p>}
  </>
}
