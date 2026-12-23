import type { Metadata } from 'next'
import Link from 'next/link'
import { Blank, Head } from '@/components/desk-ui'
import { myOverview } from '@/lib/cabinet'
import { day, time } from '@/lib/format'

export const metadata: Metadata = { title: 'Baholar' }

export default async function Results() {
  const { results, tasks, courses } = await myOverview('/kabinet/natijalar')
  const graded = tasks.filter(t => t.score !== null), avg = graded.length ? Math.round(graded.reduce((a, t) => a + t.score!, 0) / graded.length) : null
  return <>
    <Head title="Baholar" hint="Har bir urinishingiz va ustoz izohlari." />
    {results.length ? <>
      <dl className="kpis"><div><dt>Oʻrtacha eng yaxshi natija</dt><dd>{avg === null ? 'Hali yoʻq' : `${avg}%`}</dd></div><div><dt>Topshirilgan ishlar</dt><dd>{tasks.filter(t => t.state === 'done').length} / {tasks.length}</dd></div><div><dt>Tugagan darslar</dt><dd>{courses.reduce((a, c) => a + c.done, 0)}</dd></div></dl>
      <section className="card flush"><div className="scroll"><table className="tbl"><thead><tr><th>Dars</th><th className="hide-s">Kurs</th><th className="hide-s">Sana</th><th>Natija</th></tr></thead>
        <tbody>{results.slice(0, 200).map(r => <tr key={r.id}><td><Link href={`/oqish/${r.slug}/${r.lessonId}`} className="main-link">{r.lesson}</Link>{r.comment && <p className="mute small" style={{ whiteSpace: 'pre-line', maxWidth: '60ch' }}>Ustoz: {r.comment}</p>}</td><td className="hide-s">{r.course}</td><td className="hide-s nw">{day(r.at)}, {time(r.at)}</td>
          <td className="nw">{r.pending ? <span className="tag">Tekshirilmoqda</span> : <strong className="num">{r.score}%</strong>}</td></tr>)}</tbody></table></div></section></>
      : <section className="card"><Blank icon="chart" title="Hali baho yoʻq" action={<Link href="/kabinet/topshiriqlar" className="btn">Topshiriqlarni ochish</Link>}>Birinchi testni yechganingizdan keyin natija shu yerda chiqadi.</Blank></section>}</>
}
