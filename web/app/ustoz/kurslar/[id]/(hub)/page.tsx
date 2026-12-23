import type { Metadata } from 'next'
import { addModule } from '../../../actions'
import { Blank } from '@/components/desk-ui'
import { Form } from '@/components/form'
import { Modal } from '@/components/overlay'
import { Builder } from '@/components/teacher'
import { outline } from '@/lib/core/learning'
import { getDb } from '@/lib/db'
import { deskCourse } from '@/lib/desk'

export const metadata: Metadata = { title: 'Kurs dasturi' }

export default async function Program({ params }: PageProps<'/ustoz/kurslar/[id]'>) {
  const { course } = await deskCourse((await params).id)
  const plan = await outline(await getDb(), course.id)
  const total = plan.reduce((n, m) => n + m.lessons.length, 0)
  const add = <Modal label="Modul qoʻshish" icon="plus" className="btn line sm" title="Yangi modul" hint="Modul mavzuga oid darslarni birlashtiradi."><Form action={addModule.bind(null, course.id)} submit="Qoʻshish"><label className="field"><span>Modul nomi</span><input className="in" name="title" required maxLength={200} autoFocus /></label></Form></Modal>
  return <>
    <div className="row between"><p className="mute">{plan.length} ta modul, {total} ta dars{total > 1 && '. Tartibni sudrab yoki menyudan oʻzgartiring.'}</p>{add}</div>
    {plan.length ? <Builder courseId={course.id} initial={plan} /> : <div className="card"><Blank icon="book" title="Dastur boʻsh">Modul qoʻshing, keyin ichiga darslarni yozasiz.</Blank></div>}
  </>
}
