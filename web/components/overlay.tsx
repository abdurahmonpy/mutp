'use client'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './icons'

export const toast = (text: string, bad = false) => window.dispatchEvent(new CustomEvent('xabar', { detail: { text, bad } }))
export function Toaster() {
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const show = (e: Event) => { const m = (e as CustomEvent<{ text: string; bad: boolean }>).detail; setMsg(m); clearTimeout(t); t = setTimeout(() => setMsg(null), m.bad ? 8000 : 4000) }
    window.addEventListener('xabar', show)
    return () => { window.removeEventListener('xabar', show); clearTimeout(t) }
  }, [])
  return <div className="toaster" role="status">{msg && <p className={msg.bad ? 'bad' : undefined}><Icon name={msg.bad ? 'cross' : 'check'} size={18} />{msg.text}</p>}</div>
}

const Close = createContext<(() => void) | null>(null)
export const useClose = () => useContext(Close)

export function Modal({ label, title, hint, className = 'btn', icon, wide, children }: {
  label: ReactNode; title: string; hint?: ReactNode; className?: string; icon?: IconName; wide?: boolean; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  // Brauzer birinchi tugmaga (yopish) fokus beradi: yoziladigan maydon bo'lsa, kursor o'shanga tushsin.
  useEffect(() => { if (!open) return; ref.current?.showModal(); ref.current?.querySelector<HTMLElement>('.modal > :not(header) :is(input:not([type=hidden], [type=checkbox], [type=radio], [type=file]), textarea), .modal > input:not([type=hidden])')?.focus() }, [open])
  const close = () => ref.current?.close()
  return <>
    <button type="button" className={className} onClick={() => setOpen(true)}>{icon && <Icon name={icon} size={18} />}{label}</button>
    {open && <dialog ref={ref} className={wide ? 'wide' : undefined} aria-label={title} onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) close() }}>
      <div className="modal">
        <header><div className="stack tight"><h2>{title}</h2>{hint && <p className="mute small">{hint}</p>}</div><button type="button" className="icon" onClick={close} aria-label="Yopish"><Icon name="cross" /></button></header>
        <Close value={close}>{children}</Close>
      </div>
    </dialog>}
  </>
}

/** Qator oxiridagi amallar menyusi. */
export function Menu({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', out)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', out) }
  }, [open])
  return <div className="menu" ref={box}>
    <button type="button" className="icon" aria-label={label} aria-expanded={open} onClick={() => setOpen(o => !o)}><Icon name="more" /></button>
    {open && <div className="menu-list" onClick={e => { if ((e.target as Element).closest('a, button')) setTimeout(() => setOpen(false)) }}>{children}</div>}
  </div>
}
