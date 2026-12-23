'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** Foydalanuvchi Telegramdan qaytganda sahifa o'zi yangilanadi. */
export function Poll() {
  const router = useRouter()
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) router.refresh() }, 3000)
    return () => clearInterval(t)
  }, [router])
  return null
}
