'use client'
import { useState, type ReactNode } from 'react'
import { adrasUrl } from '@/lib/adras'
import { coverUrl } from '@/lib/cover'
import { Icon, type IconName } from './icons'

/* eslint-disable @next/next/no-img-element */
const COURSE = 'Grammatika asoslari', P = 'anor'
const Art = ({ t, p = P }: { t: string; p?: string }) => <img src={coverUrl(p, t)} alt="" />
const Face = ({ n, i }: { n: string; i: number }) => <span className={`ava h${i}`}>{n}</span>

type View = { key: string; icon: IconName; tab: string; text: string }
const VIEWS: View[] = [
  { key: 'kurs', icon: 'book', tab: 'Kurs yigʻish', text: 'Modul va darslarni sudrab joylaysiz. Oʻquvchi tayyor sahifani koʻradi.' },
  { key: 'pul', icon: 'wallet', tab: 'Pul qabul qilish', text: 'Pul kartangizga tushadi. Tugmani bossangiz, kurs shu zahoti ochiladi.' },
  { key: 'ish', icon: 'quiz', tab: 'Ishni tekshirish', text: 'Bahoni tanlab koʻring: izohingiz oʻquvchining telefoniga boradi.' },
  { key: 'son', icon: 'chart', tab: 'Natijani koʻrish', text: 'Kim oʻqiyapti, kim toʻxtab qolgan, qaysi kanal sotyapti: bitta sahifada.' },
]

/** Bitta ish ikki tomondan: chapda ustozning kompyuteri, o'ngda o'quvchining telefoni. */
export function Tour() {
  const [at, setAt] = useState('pul'), [paid, setPaid] = useState(false), [mark, setMark] = useState<number | null>(null)
  const view = VIEWS.find(v => v.key === at)!
  return <div className="tour">
    <div className="tour-tabs" role="group" aria-label="Qaysi ishni koʻrsatay">{VIEWS.map(v => <button key={v.key} type="button" aria-pressed={v.key === at} onClick={() => setAt(v.key)}><Icon name={v.icon} />{v.tab}</button>)}</div>
    <p className="tour-text" aria-live="polite">{view.text}</p>
    <div className="tour-stage">
      <div className="win">
        <div className="win-bar" aria-hidden><i /><i /><i /><span>ustozxona / dilnoza-english</span></div>
        <div className="win-body">
          <aside aria-hidden><div className="win-school"><img src={adrasUrl(P, 'Dilnoza English')} alt="" /><b>Dilnoza English</b></div>
            {([['home', 'Bugun'], ['book', 'Kurslar', 'kurs'], ['wallet', 'Sotuvlar', 'pul'], ['inbox', 'Tekshirish', 'ish'], ['people', 'Oʻquvchilar'], ['chart', 'Statistika', 'son'], ['image', 'Maktab sayti']] as [IconName, string, string?][]).map(([icon, t, k]) => <span key={t} className={k === at ? 'on' : undefined}><Icon name={icon} size={17} />{t}</span>)}</aside>
          <div className="win-main" key={at}>{at === 'kurs' ? <Build /> : at === 'pul' ? <Money paid={paid} set={setPaid} /> : at === 'ish' ? <Work mark={mark} set={setMark} /> : <Numbers />}</div>
        </div>
      </div>
      <div className="fon" aria-hidden><div className="fon-in" key={`${at}${paid}${mark}`}><Phone at={at} paid={paid} mark={mark} /></div></div>
    </div>
  </div>
}

function Build() {
  const rows: [string, IconName, string][] = [['Present Simple: har kungi ishlar', 'play', '12 daqiqa'], ['Mashq: -s qoʻshiladimi?', 'quiz', '8 savol'], ['Yozma ish: mening kunim', 'file', 'Ustoz tekshiradi']]
  const [list, setList] = useState(rows), move = (i: number) => setList(l => { const n = [...l]; [n[i], n[i - 1]] = [n[i - 1], n[i]]; return n })
  return <><div className="row between"><h3>{COURSE}</h3><span className="tag ok">Sotuvda</span></div>
    <div className="mod"><p><b>1-modul.</b> Hozirgi zamon</p><ol>{list.map(([t, icon, note], i) => <li key={t}><span className={`type ${icon}`}><Icon name={icon} size={16} /></span><span className="grow">{t}</span><span className="mute small">{note}</span><button type="button" className="icon" disabled={!i} onClick={() => move(i)} aria-label={`${t}: yuqoriga`}><Icon name="up" size={16} /></button></li>)}</ol></div>
    <div className="mod shut"><p><b>2-modul.</b> Oʻtgan zamon <span className="mute small">3 ta dars</span></p></div></>
}

function Money({ paid, set }: { paid: boolean; set: (v: boolean) => void }) {
  return <><div className="row between"><h3>Yangi chek</h3><span className={`tag ${paid ? 'ok' : 'warn'}`}>{paid ? 'Tasdiqlandi' : 'Kutilmoqda'}</span></div>
    <div className="pay"><div className="chek" aria-hidden><b>450 000</b><i /><i /><i /><span>•••• 4417</span></div>
      <div><div className="person"><Face n="MK" i={2} /><div><b>Madina Karimova</b><p className="mute small">{COURSE}, “Ustoz bilan” tarifi</p></div></div>
        <p className="sum">450 000 soʻm</p>
        {paid ? <p className="note ok">Madinaga kurs ochildi. <button type="button" className="link" onClick={() => set(false)}>Qaytadan koʻrish</button></p>
          : <button type="button" className="btn" onClick={() => set(true)}>Pul tushdi, tasdiqlash</button>}</div></div></>
}

function Work({ mark, set }: { mark: number | null; set: (n: number) => void }) {
  return <><div className="row between"><h3>Yozma ish: mening kunim</h3><div className="person small"><Face n="JT" i={4} />Jasur Toshmatov</div></div>
    <p className="essay">Every day I <del>wakes</del> <ins>wake</ins> up at six. My brother <mark>goes</mark> to school by bus and I walk with him to the stop.</p>
    <p className="say-it"><Icon name="text" size={17} />“goes” toʻgʻri ishlatilgan. “I” bilan -s qoʻshilmaydi.</p>
    <div className="row" role="group" aria-label="Baho">{[60, 80, 100].map(n => <button key={n} type="button" className={`btn ${mark === n ? 'gold' : 'line'}`} aria-pressed={mark === n} onClick={() => set(n)}>{n}%</button>)}</div></>
}

function Numbers() {
  const bars = [34, 52, 41, 66, 48, 73, 58, 88, 71, 96]
  return <><div className="row between"><h3>Oxirgi 30 kun</h3><span className="mute small">Namuna raqamlar</span></div>
    <div className="nums3"><div><span>Tushum</span><b>4 920 000</b></div><div><span>Yangi oʻquvchi</span><b>17</b></div><div><span>Toʻxtab qolgan</span><b>10</b></div></div>
    <div className="cols2"><div className="mini-bars" aria-hidden>{bars.map((h, i) => <i key={i} style={{ height: `${h}%`, animationDelay: `${i * 40}ms` }} />)}</div>
      <ul>{([['Telegram', 64], ['Instagram', 27], ['YouTube', 9]] as const).map(([t, n]) => <li key={t}><span>{t}</span><span className="lane"><i style={{ width: `${n}%` }} /></span><b className="num">{n}%</b></li>)}</ul></div></>
}

function Phone({ at, paid, mark }: { at: string; paid: boolean; mark: number | null }): ReactNode {
  if (at === 'kurs') return <><div className="fon-art"><Art t={COURSE} /></div><b className="t">{COURSE}</b><p className="mute">8 ta dars, boshlangʻich</p><p className="sum">250 000 soʻm</p><span className="btn wide">Kursni olish</span></>
  if (at === 'pul') return <><div className="fon-art"><Art t={COURSE} />{!paid && <span className="shade"><Icon name="lock" size={30} /></span>}</div><b className="t">{paid ? 'Kurs ochildi!' : 'Chek tekshirilmoqda'}</b><p className="mute">{paid ? 'Birinchi dars sizni kutmoqda.' : 'Ustoz pul tushganini koʻrishi bilan kurs ochiladi.'}</p><span className={`btn wide ${paid ? 'gold' : 'line'}`}>{paid ? 'Darsni boshlash' : 'Kutilmoqda'}</span></>
  if (at === 'ish') return <><p className="mute">Yozma ish: mening kunim</p><div className={`ring-mark${mark ? ' on' : ''}`} style={{ '--v': mark ?? 0 } as React.CSSProperties}><b>{mark ? `${mark}%` : '…'}</b></div><b className="t">{mark ? 'Ishingiz baholandi' : 'Ustoz tekshiryapti'}</b>{mark ? <p className="quote small">“goes” toʻgʻri ishlatilgan. “I” bilan -s qoʻshilmaydi.</p> : <p className="mute">Baho chiqishi bilan xabar keladi.</p>}</>
  return <><p className="mute">Salom, Madina</p><b className="t">Bu hafta yana 2 kun</b><ol className="days">{['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map((d, i) => <li key={d}><i style={[0, 1, 3].includes(i) ? { backgroundImage: `url("${adrasUrl(P, 'Madina')}")` } : undefined} />{d}</li>)}</ol><div className="fon-art low"><Art t={COURSE} /></div><span className="btn wide gold">Davom ettirish</span></>
}
