import type { Metadata } from 'next'
import Link from 'next/link'
import { Blank, Head } from '@/components/desk-ui'
import { requireUser } from '@/lib/auth'
import { dayYear, som } from '@/lib/format'
import { myOrders, ORDER_STATES } from '@/lib/queries'

export const metadata: Metadata = { title: 'Toʻlovlar' }

export default async function Payments() {
  const rows = await myOrders((await requireUser('/kabinet/tolovlar')).id)
  return <>
    <Head title="Toʻlovlar" hint="Yuborgan cheklaringiz va ularning holati." />
    <section className="card flush">{rows.length ? <div className="scroll"><table className="tbl"><thead><tr><th>Kurs</th><th className="hide-s">Tarif</th><th className="hide-s">Sana</th><th>Summa</th><th>Holati</th></tr></thead>
      <tbody>{rows.map(({ order: o, title, slug }) => <tr key={o.id}><td><Link href={o.status === 'approved' ? `/kabinet/kurslar/${slug}` : `/k/${slug}/olish`} className="main-link">{title}</Link>{o.rejectReason && <p className="mute small">Sababi: {o.rejectReason}</p>}</td><td className="hide-s">{o.tariffName}</td><td className="hide-s nw">{dayYear(o.createdAt)}</td><td className="nw num">{som(o.amount)}</td>
        <td><span className={`tag ${ORDER_STATES[o.status][0]}`}>{ORDER_STATES[o.status][1]}</span></td></tr>)}</tbody></table></div>
      : <Blank icon="wallet" title="Toʻlov hali boʻlmagan">Pullik kurs olganingizda chek va uning holati shu yerda turadi.</Blank>}</section></>
}
