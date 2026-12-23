'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './icons'

/** Video ustida o'quvchi raqami yuradi. To'liq ekranda ham yo'qolmasligi uchun butun ramka kattalashadi. */
export function Player({ mark, children }: { mark: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [full, setFull] = useState(false)
  useEffect(() => {
    if (!full) return
    const left = () => { if (!document.fullscreenElement) setFull(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false) }
    document.addEventListener('fullscreenchange', left)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('fullscreenchange', left); document.removeEventListener('keydown', esc) }
  }, [full])
  const open = () => {
    setFull(true)
    // iPhone bunga ruxsat bermaydi: u yerda ramka brauzer oynasini to'ldiradi
    box.current?.requestFullscreen?.().catch(() => {})
  }
  const close = () => { setFull(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
  return <div className="stack tight"><div className={`player${full ? ' full' : ''}`} ref={box} onContextMenu={e => e.preventDefault()}><div className="frame">{children}<span className="mark-over" aria-hidden>{mark}</span></div>
    {full && <button type="button" className="icon" onClick={close} aria-label="Toʻliq ekrandan chiqish"><Icon name="cross" /></button>}</div>
    <div><button type="button" className="link small" onClick={open}>Toʻliq ekranda koʻrish</button></div></div>
}
