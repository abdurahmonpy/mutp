import type { Metadata } from 'next'
import { requireSchool } from '@/lib/auth'
import { day, som } from '@/lib/format'
import { schoolOrders } from '@/lib/queries'

export const metadata: Metadata = { title: 'Sotuvlar' }

export default async function Sales() {
  const { school } = await requireSchool()
  const rows = await schoolOrders(school.id, ['approved', 'rejected'])
  return <><h1>Sotuvlar</h1>
    {rows.length ? <div className="scroll"><table className="table"><thead><tr><th>Sana</th><th>Oʻquvchi</th><th>Kurs</th><th>Holati</th><th className="r">Summa</th></tr></thead>
      <tbody>{rows.map(({ order: o, student, title }) => <tr key={o.id}><td style={{ whiteSpace: 'nowrap' }}>{day(o.reviewedAt ?? o.createdAt)}</td><td><strong>{student}</strong></td>
        <td>{title} <span className="mute">“{o.tariffName}”</span></td><td>{o.status === 'approved' ? <a href={`/f/${o.receiptId}`} target="_blank" rel="noopener">Tasdiqlangan</a> : <span className="verdict bad">Rad etilgan: {o.rejectReason}</span>}</td>
        <td className="r num" style={{ whiteSpace: 'nowrap', textDecoration: o.status === 'rejected' ? 'line-through' : undefined }}>{som(o.amount)}</td></tr>)}</tbody></table></div>
      : <p className="mute">Tasdiqlangan va rad etilgan cheklar shu yerda saqlanadi.</p>}</>
}
