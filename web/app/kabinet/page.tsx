import type { Metadata } from 'next'
import Link from 'next/link'
import { saveGoal } from './actions'
import { Form } from '@/components/form'
import { Icon } from '@/components/icons'
import { Silk } from '@/components/silk'
import { CourseCard, Cover, tint } from '@/components/ui'
import { CoursePath } from '@/components/path'
import { Count } from '@/components/count'
import { TaskRow } from '@/components/task-row'
import { Weave, YearCloth } from '@/components/weave'
import { adrasUrl } from '@/lib/adras'
import { myOverview, myPalette } from '@/lib/cabinet'
import { day, time } from '@/lib/format'
import { catalog } from '@/lib/queries'

export const metadata: Metadata = { title: { absolute: 'Kabinetim | Ustozxona' } }
const DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']

export default async function Cabinet() {
  const { user, courses, results, tasks, events, activity, today, week, streak, current: c } = await myOverview()
  const first = user.name.split(' ')[0], color = myPalette(user.id)
  const did = week.filter(d => d.on).length, left = user.weeklyGoal - did
  const open = tasks.filter(t => t.state === 'todo' || t.state === 'retry'), others = courses.filter(x => x !== c)
  const fresh = courses.length ? [] : await catalog({ limit: 3 })
  const scores = tasks.flatMap(t => t.score === null ? [] : [t.score])
  return <>
    <section className="loomhero" style={tint(c?.school.palette ?? color)}>
      <div className="say">{c ? <>
        <p>Salom, {first}. {c.done ? 'Matongiz shu yerda toʻxtagan.' : 'Dastgoh tayyor, birinchi darsdan boshlang.'}</p>
        <h1>{c.course.title}</h1>
        <p className="next">{c.next ? c.next.at ? <>Keyingi dars {day(c.next.at)} kuni ochiladi: <strong>{c.next.title}</strong></> : <>Keyingi dars: <strong>{c.next.title}</strong></> : 'Darslar hali qoʻshilmagan'}</p>
        <div className="row">{c.next && !c.next.at && <Link href={`/oqish/${c.course.slug}/${c.next.id}`} className="btn gold big">{c.done ? 'Davom ettirish' : 'Boshlash'}</Link>}<Link href={`/kabinet/kurslar/${c.course.slug}`} className="btn glass">Kurs dasturi</Link></div>
      </> : <><p>Salom, {first}.</p><h1>{courses.length ? 'Hamma kursingiz tugagan' : 'Dastgohingiz boʻsh turibdi'}</h1>
        <p className="next">{courses.length ? 'Yangi mato boshlash uchun yana bir kurs tanlang.' : 'Birinchi kursni tanlang. Har tugatgan darsingiz matoga bir parcha qoʻshadi.'}</p><div className="row"><Link href="/kurslar" className="btn gold big">Kurs tanlash</Link></div></>}
      </div>
      <div className="loombox"><Silk mode="loom" seed={c?.course.title ?? user.name} palette={c?.school.palette ?? color} woven={c ? (c.total ? c.done / c.total : 0) : courses.length ? 1 : .08} /></div>
      {c && <p className="woven num">{c.total} darsdan {c.done} tasi toʻqildi</p>}
    </section>

    {c && <section className="card stack road" style={tint(c.school.palette)}><div className="row between"><h2>Kurs yoʻlingiz</h2><span className="mute small num">{c.percent}%</span></div><CoursePath c={c} /></section>}
    {courses.length > 0 && <div className="tiles">
      <div className="tile sun"><Icon name="clock" size={24} /><span>Uzluksiz oʻqish</span><Count>{`${streak} kun`}</Count><span className="delta">{streak ? 'Ertaga ham kelsangiz, oshadi' : 'Bugun bitta dars yetadi'}</span></div>
      <Link href="/kabinet/kurslar" className="tile sky"><Icon name="book" size={24} /><span>Tugatgan darslar</span><Count>{String(courses.reduce((n, x) => n + x.done, 0))}</Count><span className="delta">{courses.length} ta kursda</span></Link>
      <Link href="/kabinet/natijalar" className="tile rose"><Icon name="quiz" size={24} /><span>Oʻrtacha natija</span><Count>{scores.length ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%` : 'Hali yoʻq'}</Count><span className="delta">{results.length} ta urinish</span></Link>
      <Link href="/kabinet/sertifikatlar" className="tile plum"><Icon name="award" size={24} /><span>Sertifikatlar</span><Count>{String(courses.filter(x => x.e.certificateCode).length)}</Count><span className="delta">Havolasi bilan tekshiriladi</span></Link>
    </div>}

    {courses.length > 0 && <div className="cols">
      <div className="stack loose">
        <section className="card stack"><div className="row between"><h2>Hozir qiladigan ishlar</h2>{open.length > 4 && <Link href="/kabinet/topshiriqlar" className="link small">Hammasi: {open.length}</Link>}</div>
          {open.length ? <ul className="todo">{open.slice(0, 4).map(t => <TaskRow key={t.lessonId} t={t} />)}</ul> : <p className="mute">Ochiq test yoki topshiriq yoʻq. Keyingi darsga oʻting.</p>}</section>
        <section className="card stack"><div className="row between"><h2>Yarim yillik matongiz</h2><span className="mute small">{[...activity.values()].reduce((a, b) => a + b, 0)} ta dars va test</span></div>
          <div className="scroll"><YearCloth activity={activity} today={today} seed={user.name} palette={color} /></div>
          <p className="mute small">Oʻqigan har kuningiz bitta katakni ochadi. Koʻproq ish qilgan kun toʻqroq chiqadi.</p></section>
      </div>
      <div className="stack loose">
        <section className="card stack goal">
          <h2>{left <= 0 ? 'Haftalik maqsad bajarildi' : `Bu hafta yana ${left} kun`}</h2>
          <ol className="week">{week.map((d, i) => <li key={d.day} className={`${d.on ? 'on' : ''}${d.day === today ? ' now' : ''}`}><i style={d.on ? { backgroundImage: `url("${adrasUrl(color, user.name)}")`, backgroundPosition: `${i * 16}% 50%` } : undefined} /><span>{DAYS[i]}</span><span className="sr">{d.on ? 'oʻqilgan' : 'oʻqilmagan'}</span></li>)}</ol>
          <p>{streak > 1 ? <><strong>{streak} kun</strong> uzluksiz oʻqiyapsiz.</> : streak ? 'Bugungi kun hisobga olindi. Ertaga ham keling.' : 'Bugun bitta dars oʻtsangiz, zanjir boshlanadi.'}</p>
          <details><summary className="link small">Maqsad: haftasiga {user.weeklyGoal} kun</summary>
            <Form action={saveGoal} submit="Saqlash" button="btn sm" className="stack"><fieldset className="nums"><legend className="sr">Haftasiga necha kun</legend>{[1, 2, 3, 4, 5, 6, 7].map(n => <label key={n}><input type="radio" name="days" value={n} defaultChecked={n === user.weeklyGoal} /><span>{n}</span></label>)}</fieldset></Form></details>
        </section>
        {events.length > 0 && <section className="card stack"><div className="row between"><h2>Yaqin kunlar</h2><Link href="/kabinet/jadval" className="link small">Jadval</Link></div>
          <ul className="todo">{events.slice(0, 4).map((e, i) => <li key={i}><span className="date"><b>{day(e.at).split('-')[0]}</b>{day(e.at).split('-')[1]?.slice(0, 3)}</span><div className="grow"><Link href={e.href} className="main-link">{e.title}</Link><p className="mute small">{e.course}, {time(e.at)}</p></div></li>)}</ul></section>}
        {others.length > 0 && <section className="card stack"><div className="row between"><h2>Boshqa kurslarim</h2><Link href="/kabinet/kurslar" className="link small">Hammasi</Link></div>
          <ul className="todo">{others.slice(0, 4).map(x => <li key={x.e.id}><span className="mini"><Cover course fileId={x.course.coverId} seed={x.course.title} palette={x.school.palette} /></span><div className="grow stack tight"><Link href={`/kabinet/kurslar/${x.course.slug}`} className="main-link">{x.course.title}</Link><Weave percent={x.percent} seed={x.course.title} palette={x.school.palette} /></div>{x.percent === 100 ? <Icon name="award" /> : <span className="small num">{x.percent}%</span>}</li>)}</ul></section>}
      </div>
    </div>}
    {fresh.length > 0 && <section className="stack loose"><h2>Boshlash uchun</h2><div className="courses">{fresh.map(x => <CourseCard key={x.id} c={x} />)}</div></section>}
  </>
}
