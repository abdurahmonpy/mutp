import Link from 'next/link'
import { readNotifications } from '@/app/actions'
import { day, time } from '@/lib/format'
import { unread } from '@/lib/queries'

export async function Inbox({ userId, skip }: { userId: number; skip?: string }) {
  const items = (await unread(userId)).filter(n => n.href !== skip)
  if (!items.length) return null
  return <section className="panel stack" aria-label="Yangi xabarlar">
    <div className="row between"><h3>Yangi xabarlar</h3><form action={readNotifications}><button className="link small">Oʻqildi deb belgilash</button></form></div>
    <ul className="stack">{items.map(n => <li key={n.id}><Link href={n.href}><strong>{n.title}</strong></Link>
      <p className="small">{n.body} <span className="mute">{day(n.createdAt)}, {time(n.createdAt)}</span></p></li>)}</ul>
  </section>
}
