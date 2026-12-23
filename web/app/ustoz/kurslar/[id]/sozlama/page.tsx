import type { Metadata } from 'next'
import Link from 'next/link'
import { and, eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { saveCourse } from '../../../actions'
import { FileDrop, Form } from '@/components/form'
import { Section, TariffEditor } from '@/components/teacher'
import { requireSchool } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { courseTariffs } from '@/lib/queries'
import { courses } from '@/lib/schema'

export const metadata: Metadata = { title: 'Kurs sozlamalari' }
const CATEGORIES = ['Tillar', 'Matematika', 'Tabiiy fanlar', 'Dasturlash', 'Dizayn', 'Marketing', 'Biznes', 'Imtihonga tayyorlov', 'Hunar', 'Sanʼat va musiqa', 'Boshqa']
const LEVELS = ['Boshlangʻich', 'Oʻrta', 'Yuqori']

export default async function Settings({ params }: PageProps<'/ustoz/kurslar/[id]/sozlama'>) {
  const { school } = await requireSchool()
  const [c] = await (await getDb()).select().from(courses).where(and(eq(courses.id, Number((await params).id) || 0), eq(courses.schoolId, school.id)))
  if (!c) notFound()
  const tariffs = await courseTariffs(c.id)
  return <>
    <div className="stack tight"><Link href={`/ustoz/kurslar/${c.id}`} className="mute">{c.title}</Link><h1>Narx va sozlamalar</h1></div>
    <Form action={saveCourse.bind(null, c.id)} submit="Saqlash" className="editor" showOk>
      <Section title="Tariflar" hint="Bitta narx boʻlsa, bitta tarif yetarli."><TariffEditor key={tariffs.map(t => t.id).join()} initial={tariffs} /></Section>
      <Section title="Kurs sahifasi">
        <label className="field"><span>Nomi</span><input className="in" name="title" defaultValue={c.title} required maxLength={120} /></label>
        <label className="field"><span>Qisqacha</span><textarea className="in" name="summary" defaultValue={c.summary} maxLength={300} style={{ minHeight: 70 }} placeholder="Kurs kim uchun va nima beradi, 1–2 gapda" /></label>
        <label className="field"><span>Oʻquvchi kurs oxirida nimani biladi</span><textarea className="in" name="outcomes" defaultValue={c.outcomes.join('\n')} placeholder="Har birini yangi qatordan yozing" /></label>
        <label className="field"><span>Batafsil</span><textarea className="in" name="description" defaultValue={c.description} maxLength={8000} /></label>
        <div className="grid2">
          <label className="field"><span>Yoʻnalish</span><select className="in" name="category" defaultValue={c.category}><option value="">Tanlanmagan</option>{CATEGORIES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label className="field"><span>Daraja</span><select className="in" name="level" defaultValue={c.level}><option value="">Tanlanmagan</option>{LEVELS.map(x => <option key={x}>{x}</option>)}</select></label>
        </div>
        <div className="field"><span>Muqova</span><FileDrop name="cover" access="public" accept="image/jpeg,image/png,image/webp" initial={c.coverId} label="Rasm tanlang" hint="Boʻsh qolsa, kurs nomidan adras toʻqiladi" /></div>
      </Section>
      <Section title="Qoidalar">
        <label className="check"><input type="checkbox" name="sequential" defaultChecked={c.sequential} /><span>Darslar ketma-ket ochilsin<br /><span className="small mute">Oldingi dars tugamaguncha keyingisi yopiq turadi</span></span></label>
        <label className="check"><input type="checkbox" name="unlisted" defaultChecked={c.unlisted} /><span>Faqat havola orqali<br /><span className="small mute">Kurs katalogda va maktab sahifasida koʻrinmaydi</span></span></label>
        <label className="field" style={{ maxWidth: 260 }}><span>Oʻrinlar soni</span><input className="in num" name="seatLimit" inputMode="numeric" defaultValue={c.seatLimit ?? ''} placeholder="Cheklanmagan" /></label>
      </Section>
    </Form>
  </>
}
