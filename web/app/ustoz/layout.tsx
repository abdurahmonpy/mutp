import type { Metadata } from 'next'
import Link from 'next/link'
import { logoutAction } from '@/app/actions'
import { SideNav } from '@/components/teacher'
import { Cover } from '@/components/ui'
import { requireSchool } from '@/lib/auth'
import { queueSize } from '@/lib/queries'

export const metadata: Metadata = { title: { default: 'Maktabim', template: '%s | Ustozxona' }, robots: 'noindex' }

export default async function DeskLayout({ children }: LayoutProps<'/ustoz'>) {
  const { school } = await requireSchool()
  return <div className="desk">
    <aside className="side">
      <div className="cloth"><Cover seed={school.name} palette={school.palette} /></div>
      <div className="who"><strong>{school.name}</strong><Link className="small mute" href={`/u/${school.handle}`}>Sahifani koʻrish</Link></div>
      <SideNav queue={await queueSize(school.id)} />
      <div className="end small"><Link href="/oqish">Oʻqishim</Link><Link href="/hisob">Hisob</Link><form action={logoutAction}><button className="link">Chiqish</button></form></div>
    </aside>
    <main className="work">{children}</main>
  </div>
}
