import type { Metadata } from 'next'
import Link from 'next/link'
import { saveSchool } from '../actions'
import { FileDrop, Form } from '@/components/form'
import { PalettePicker, Section } from '@/components/teacher'
import { requireSchool } from '@/lib/auth'
import { showCard } from '@/lib/format'

export const metadata: Metadata = { title: 'Maktab' }

export default async function SchoolSettings() {
  const { school: s } = await requireSchool()
  return <><h1>Maktab</h1>
    <Form action={saveSchool} submit="Saqlash" className="editor" showOk>
      <Section title="Toʻlov kartasi" hint="Oʻquvchi pulni shu kartaga oʻtkazadi. Raqamni faqat hisobiga kirgan xaridor toʻlov sahifasida koʻradi.">
        <div className="grid2">
          <label className="field"><span>Karta raqami</span><input className="in num" name="card" inputMode="numeric" autoComplete="off" defaultValue={showCard(s.cardNumber)} placeholder="8600 0000 0000 0000" /></label>
          <label className="field"><span>Karta egasi</span><input className="in" name="holder" autoComplete="off" defaultValue={s.cardHolder} maxLength={60} placeholder="ISM FAMILIYA" /></label>
        </div>
      </Section>
      <Section title="Koʻrinishi">
        <label className="field"><span>Nomi</span><input className="in" name="name" defaultValue={s.name} required maxLength={60} /></label>
        <label className="field"><span>Sahifa manzili</span><span className="row" style={{ flexWrap: 'nowrap', gap: 6, fontWeight: 400 }}><span className="mute">/u/</span><input className="in" name="handle" defaultValue={s.handle} required maxLength={30} autoCapitalize="off" spellCheck={false} /></span><small className="small">Oʻzgartirsangiz, eski havola ishlamay qoladi</small></label>
        <PalettePicker value={s.palette} name={s.name} />
        <div className="field"><span>Logotip (ixtiyoriy)</span><FileDrop name="logo" access="public" accept="image/jpeg,image/png,image/webp" initial={s.logoId} label="Rasm tanlang" hint="Kvadrat rasm yaxshi koʻrinadi" /></div>
      </Section>
      <Section title="Maktab haqida">
        <label className="field"><span>Bir gapda</span><input className="in" name="headline" defaultValue={s.headline} maxLength={160} placeholder="Kimga, nimani oʻrgatasiz" /></label>
        <label className="field"><span>Batafsil</span><textarea className="in" name="about" defaultValue={s.about} maxLength={3000} placeholder="Tajribangiz, dars berish usulingiz" /></label>
        <label className="field" style={{ maxWidth: 320 }}><span>Telegram</span><input className="in" name="telegram" defaultValue={s.telegram ? `@${s.telegram}` : ''} placeholder="@kanal_nomi" autoCapitalize="off" /></label>
      </Section>
    </Form>
    <p>Ism, parol va chiqish <Link href="/hisob">Hisob</Link> sahifasida.</p></>
}
