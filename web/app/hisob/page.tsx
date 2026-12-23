import type { Metadata } from 'next'
import Link from 'next/link'
import { changePassword, logoutAction, saveAccount } from '@/app/actions'
import { PasswordField } from '@/components/auth-shell'
import { Form } from '@/components/form'
import { Footer, Header } from '@/components/ui'
import { mySchool, requireUser } from '@/lib/auth'
import { showPhone } from '@/lib/format'

export const metadata: Metadata = { title: 'Hisob' }

export default async function Account() {
  const user = await requireUser('/hisob')
  const school = await mySchool()
  return <>
    <Header />
    <main className="page stack loose" style={{ paddingTop: 'clamp(28px, 4vw, 56px)', maxWidth: 560, marginInline: 'auto' }}>
      <h1>Hisob</h1>
      <Form action={saveAccount} submit="Saqlash" showOk>
        <label className="field"><span>Ism va familiya</span><input className="in" name="name" defaultValue={user.name} required maxLength={80} /></label>
        <p className="mute">Telefon: {showPhone(user.phone)}</p>
      </Form>
      <section className="stack"><h2>Parolni almashtirish</h2>
        <Form action={changePassword} submit="Almashtirish" button="btn line" showOk>
          <label className="field"><span>Hozirgi parol</span><input className="in" type="password" name="old" autoComplete="current-password" required /></label>
          <PasswordField fresh label="Yangi parol" />
        </Form></section>
      {!school && <p>Oʻzingiz ham dars berasizmi? <Link href="/maktab-ochish">Maktab oching</Link></p>}
      <form action={logoutAction}><button className="link bad">Hisobdan chiqish</button></form>
    </main>
    <Footer />
  </>
}
