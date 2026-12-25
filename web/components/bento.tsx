'use client'
import { useState } from 'react'
import { coverUrl } from '@/lib/cover'
import { SampleQuiz } from './landing'
import { Icon, type IconName } from './icons'
import { Stage } from './stage'

const ROLES: [string, string, boolean[]][] = [['Kurator', 'topshiriqlarni tekshiradi', [true, true, false, false]], ['Menejer', 'sotuvni yuritadi', [false, true, true, false]], ['Siz', 'hammasi', [true, true, true, true]]]
const RIGHTS = ['Ishlar', 'Oʻquvchilar', 'Sotuvlar', 'Karta']

function Team() {
  const [r, setR] = useState(0)
  return <><h3>Yordamchi qoʻshing, karta sizda qolsin</h3>
    <div className="pick" role="group" aria-label="Rol">{ROLES.map(([n], i) => <button key={n} type="button" aria-pressed={i === r} onClick={() => setR(i)}>{n}</button>)}</div>
    <ul className="rights" aria-live="polite">{RIGHTS.map((t, i) => <li key={t} className={ROLES[r][2][i] ? 'yes' : undefined}><Icon name={ROLES[r][2][i] ? 'check' : 'lock'} size={16} />{t}<span className="sr">{ROLES[r][2][i] ? ' ochiq' : ' yopiq'}</span></li>)}</ul></>
}

export function Bento() {
  const kinds: [IconName, string][] = [['check', 'Bitta javob'], ['quiz', 'Bir nechta javob'], ['text', 'Qisqa javob'], ['link', 'Moslash'], ['drag', 'Tartiblash'], ['more', 'Boʻsh joy'], ['heading', 'Yozma ish'], ['file', 'Fayl']]
  return <div className="bento">
    <article className="b-quiz"><h3>Sakkiz xil savol, oltitasini tizim tekshiradi</h3><ul className="kinds">{kinds.map(([i, t]) => <li key={t}><Icon name={i} size={16} />{t}</li>)}</ul><div className="try"><p className="small mute">Yechib koʻring</p><SampleQuiz /></div></article>
    <article className="b-tg"><h3>Xabar Telegramga boradi</h3><p>Dars ochildi, ish baholandi, savolga javob keldi: oʻquvchi saytni ochmasa ham biladi.</p>
      <div className="msgs" aria-hidden><p>Yangi dars ochildi: “Was va were”</p><p>Ishingiz baholandi: 100%</p><p className="me">Rahmat, ustoz!</p></div></article>
    <article className="b-video"><h3>Videoda oʻquvchining raqami yuradi</h3><p>Yozib olib tarqatsa, kim ekani koʻrinib turadi.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="reel" aria-hidden><img src={coverUrl('tun', 'Mobil video montaj')} alt="" /><span className="go"><Icon name="play" size={26} /></span><span className="walk">+998 90 ••• 12 34</span></div></article>
    <article className="b-src"><h3>Qaysi kanal sotayotganini bilasiz</h3><ul>{([['Telegram', 92], ['Instagram', 58], ['YouTube', 31]] as const).map(([t, n]) => <li key={t}><span>{t}</span><i style={{ width: `${n}%` }} /></li>)}</ul></article>
    <article className="b-team"><Team /></article>
    <article className="b-group"><h3>Guruh jadval bilan yuradi</h3><ol aria-hidden>{Array.from({ length: 21 }, (_, i) => <li key={i} className={[1, 3, 5].includes(i % 7) ? i < 10 ? 'was' : 'soon' : undefined}>{i + 2}</li>)}</ol><p>Darslar belgilangan kuni oʻzi ochiladi.</p></article>
    <article className="b-cert"><div><h3>Kurs oxirida tekshirsa boʻladigan sertifikat</h3><p>Har birining oʻz raqami va havolasi bor. Ish beruvchi ochib, haqiqiyligini koʻradi.</p></div><div className="cert3d"><Stage things={[{ shape: 'muhr', palette: 'anor', at: [0, .08], size: 2.1, turn: [.08, -.3, .04] }]} /></div></article>
    <article className="b-promo"><h3>Promokod bering, natijasini sanang</h3><div className="ticket" aria-hidden><b>KANAL20</b><span>20% chegirma</span></div><p>Muddati va necha marta ishlashini oʻzingiz belgilaysiz.</p></article>
  </div>
}
