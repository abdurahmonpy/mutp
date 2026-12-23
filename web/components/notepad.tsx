'use client'
import { useEffect, useRef, useState } from 'react'
import { writeNote } from '@/app/kabinet/actions'

/** O'zi saqlanadigan konspekt. Saqlanmagan matn shu brauzerda ham turadi, internet uzilsa yo'qolmaydi. */
export function NotePad({ lessonId, initial }: { lessonId: number; initial: string }) {
  const [text, setText] = useState(initial)
  const [state, setState] = useState<'saved' | 'typing' | 'error'>('saved')
  const [error, setError] = useState('')
  const saved = useRef(initial), now = useRef(initial), busy = useRef(false)
  const key = `konspekt-${lessonId}`
  now.current = text
  const save = async () => {
    if (busy.current || now.current === saved.current) return
    busy.current = true
    const sent = now.current
    const r = await writeNote(lessonId, sent).catch(() => ({ error: 'Internet uzildi. Matn shu qurilmada turibdi, ulanganda saqlanadi.' }))
    busy.current = false
    if (r.error) { setError(r.error); setState('error'); return }
    saved.current = sent
    if (now.current === sent) { try { localStorage.removeItem(key) } catch {} setState('saved') } else save()
  }
  const latest = useRef(save); latest.current = save
  useEffect(() => {
    try { const kept = localStorage.getItem(key); if (kept !== null && kept !== saved.current) { setText(kept); setState('typing') } } catch {}
    const back = () => latest.current()
    window.addEventListener('online', back)
    return () => { window.removeEventListener('online', back); latest.current() }
  }, [key])
  useEffect(() => {
    if (text === saved.current) return
    const t = setTimeout(() => latest.current(), 900)
    return () => clearTimeout(t)
  }, [text])
  return <section className="notepad" id="konspekt">
    <div className="row between"><h2>Konspekt</h2><span className="small" role="status">{state === 'saved' ? (text ? 'Saqlangan' : '') : state === 'typing' ? 'Saqlanmoqda' : error}</span></div>
    <textarea value={text} maxLength={20000} aria-label="Dars konspekti" placeholder="Oʻzingiz uchun yozib boring. Faqat siz koʻrasiz." onBlur={() => save()}
      onChange={e => { setText(e.target.value); setState('typing'); try { localStorage.setItem(key, e.target.value) } catch {} }} />
  </section>
}
