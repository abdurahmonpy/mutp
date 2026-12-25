import Link from 'next/link'
import type { ReactNode } from 'react'
import { Mark } from './mark'
import { Stage } from './stage'
import { tint } from './ui'

export function AuthShell({ seed, palette = 'anor', title, children }: { seed: string; palette?: string; title: string; children: ReactNode }) {
  return <main className="auth">
    <div className="auth-stage" style={tint(palette)}><Stage things={[
      { shape: 'qalam', palette, at: [-.55, .5], turn: [0, .2, -.7] }, { shape: 'doppi', palette: 'tun', at: [.5, .56], turn: [.6, .4, -.14] },
      { shape: 'kitob', palette, seed, at: [0, 0], size: 1.5, turn: [.12, -.45, .08] },
      { shape: 'anor', palette: 'anor', at: [-.55, -.56], turn: [.25, 0, .16] }, { shape: 'piyola', palette: 'nil', at: [.52, -.58], turn: [.42, .3, .14] }]} /></div>
    <section><Link href="/" className="mark"><Mark />Ustozxona</Link><h1>{title}</h1>{children}</section>
  </main>
}
export const PhoneField = ({ value }: { value?: string }) => (
  <label className="field"><span>Telefon raqami</span>
    <input className="in num" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="90 123 45 67" required defaultValue={value} /></label>
)
export const PasswordField = ({ fresh, label = 'Parol' }: { fresh?: boolean; label?: string }) => (
  <label className="field"><span>{label}</span>
    <input className="in" name="password" type="password" autoComplete={fresh ? 'new-password' : 'current-password'} minLength={fresh ? 8 : undefined} required />
    {fresh && <small className="small">Kamida 8 ta belgi</small>}</label>
)
