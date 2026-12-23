import type { Metadata } from 'next'
import { requireSchool } from '@/lib/auth'
import { day, showPhone } from '@/lib/format'
import { schoolStudents } from '@/lib/queries'

export const metadata: Metadata = { title: 'Oʻquvchilar' }

export default async function Students() {
  const { school } = await requireSchool()
  const rows = await schoolStudents(school.id)
  return <><h1>Oʻquvchilar</h1>
    {rows.length ? <div className="scroll"><table className="table"><thead><tr><th>Ism</th><th>Telefon</th><th>Kurs</th><th>Yozilgan</th><th className="r">Tugatgan darslari</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.id}><td><strong>{r.name}</strong></td><td className="num" style={{ whiteSpace: 'nowrap' }}><a href={`tel:+${r.phone}`}>{showPhone(r.phone)}</a></td><td>{r.title}</td><td style={{ whiteSpace: 'nowrap' }}>{day(r.createdAt)}</td><td className="r num">{r.done} / {r.lessons}</td></tr>)}</tbody></table></div>
      : <p className="mute">Hali oʻquvchi yoʻq. Kurs sotilganda yoki bepul kursga yozilganda shu yerda koʻrinadi.</p>}</>
}
