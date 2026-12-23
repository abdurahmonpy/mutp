import type { Metadata } from 'next'
import Link from 'next/link'
import { createCourse } from '../actions'
import { Form } from '@/components/form'
import { Cover } from '@/components/ui'
import { requireSchool } from '@/lib/auth'
import { som } from '@/lib/format'
import { schoolCourses } from '@/lib/queries'

export const metadata: Metadata = { title: 'Kurslar' }

export default async function Courses() {
  const { school } = await requireSchool()
  const list = await schoolCourses(school.id, true)
  return <>
    <h1>Kurslar</h1>
    <Form action={createCourse} submit="Yaratish" className="row" button="btn">
      <input className="in" name="title" required maxLength={120} aria-label="Yangi kurs nomi" placeholder="Yangi kurs nomi" style={{ flex: '1 1 260px', maxWidth: 460 }} />
    </Form>
    {list.length ? <ul className="list">{list.map(c => <li key={c.id}><Link href={`/ustoz/kurslar/${c.id}`} className="row" style={{ textDecoration: 'none', flexWrap: 'nowrap', gap: 20 }}>
      <span className="cloth" style={{ width: 104, height: 72, flex: 'none' }}><Cover fileId={c.coverId} seed={c.title} palette={c.palette} /></span>
      <span className="stack tight" style={{ flex: 1, minWidth: 0 }}><strong>{c.title}</strong><span className="small mute">{c.lessons} ta dars, {c.students} ta oʻquvchi{c.price !== null && `, ${som(c.price)}${c.hasMore ? ' dan' : ''}`}</span></span>
      <span className={`tag ${c.status === 'published' ? 'ok' : ''}`}>{c.status === 'published' ? 'Sotuvda' : 'Qoralama'}</span></Link></li>)}</ul>
      : <p className="mute">Birinchi kursingizga nom bering. Darslar va narxni keyin qoʻshasiz.</p>}
  </>
}
