'use client'
import { useEffect, useRef, type ReactNode } from 'react'

/** Yon tomonga suriladigan qator ochilganda `.now` belgilangan joyi ko'rinib turadi. */
export function Follow({ children, className = '' }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current!, now = el.querySelector('.now')
    if (now) el.scrollLeft += now.getBoundingClientRect().left - el.getBoundingClientRect().left - el.clientWidth / 2
  }, [])
  return <div ref={box} className={`scroll ${className}`}>{children}</div>
}
