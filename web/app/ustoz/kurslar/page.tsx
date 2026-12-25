import type { Metadata } from 'next'
import Link from 'next/link'
import { createCourse } from '../actions'
import { Blank, Head } from '@/components/desk-ui'
import { Form } from '@/components/form'
import { Modal } from '@/components/overlay'
import { Book } from '@/components/ui'
import { requireDesk } from '@/lib/auth'
import { param } from '@/lib/desk'
import { som } from '@/lib/format'
import { schoolCourses } from '@/lib/queries'

export const metadata: Metadata = { title: 'Kurslar' }
const FILTERS = [['', 'Hammasi'], ['published', 'Sotuvda'], ['draft', 'Qoralama']] as const

export default async function Courses({ searchParams }: PageProps<'/ustoz/kurslar'>) {
  const { school } = await requireDesk('content')
  const status = param(await searchParams, 'holat')
  const all = await schoolCourses(school.id, true)
  const list = all.filter(c => !status || c.status === status)
  const create = <Modal label="Yangi kurs" icon="plus" title="Yangi kurs" hint="Hozircha faqat nomi kerak. Dars, narx va muqovani keyin qoʻshasiz.">
    <Form action={createCourse} submit="Yaratish"><label className="field"><span>Kurs nomi</span><input className="in" name="title" required maxLength={120} autoFocus placeholder="Masalan: Grammatika asoslari" /></label></Form></Modal>
  return <>
    <Head title="Kurslar">{all.length > 0 && create}</Head>
    {all.length ? <>
      <nav className="seg" aria-label="Holati" style={{ justifySelf: 'start' }}>{FILTERS.map(([v, l]) => <Link key={v} href={v ? `?holat=${v}` : '?'} aria-current={v === status ? 'true' : undefined}>{l}</Link>)}</nav>
      <div className="cgrid">{list.map(c => <Link key={c.id} href={`/ustoz/kurslar/${c.id}`} className="ccard opens" data-tilt>
        <Book cover={c.coverId} title={c.title} palette={c.palette} inside={c.inside} />
        <div><div className="row between" style={{ flexWrap: 'nowrap', alignItems: 'start' }}><h2>{c.title}</h2><span className={`tag ${c.status === 'published' ? 'ok' : ''}`}>{c.status === 'published' ? 'Sotuvda' : 'Qoralama'}</span></div>
          <p className="mute small">{c.price === null ? 'Narx belgilanmagan' : `${som(c.price)}${c.hasMore ? ' dan' : ''}`}</p>
          <dl><div><dt>Dars</dt><dd>{c.lessons}</dd></div><div><dt>Oʻquvchi</dt><dd>{c.students}</dd></div>{c.score !== null && <div><dt>Baho</dt><dd>{c.score}</dd></div>}</dl></div>
      </Link>)}</div>
      {!list.length && <p className="mute">Bu holatda kurs yoʻq.</p>}</>
      : <div className="card"><Blank icon="book" title="Birinchi kursingizni yarating" action={create}>Nom bering, keyin modullar va darslarni birma-bir qoʻshasiz.</Blank></div>}
  </>
}
