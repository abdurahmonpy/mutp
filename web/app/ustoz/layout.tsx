import type { Metadata } from 'next'
import Link from 'next/link'
import { logoutAction } from '@/app/actions'
import { searchDesk } from './actions'
import { Bell, DeskNav, DeskSwitch, MobileNav, Search, type NavGroup } from '@/components/desk'
import { Icon } from '@/components/icons'
import { Menu } from '@/components/overlay'
import { Cover, tint } from '@/components/ui'
import { myDesks, requireDesk } from '@/lib/auth'
import { bellItems, queue } from '@/lib/queries'
import { ROLES } from '@/lib/roles'

export const metadata: Metadata = { title: { default: 'Maktabim', template: '%s | Ustozxona' }, robots: 'noindex' }

export default async function DeskLayout({ children }: LayoutProps<'/ustoz'>) {
  const { user, school, role, can } = await requireDesk()
  const [q, desks, bell] = await Promise.all([queue(school.id), myDesks(), bellItems(user.id)])
  const waiting = q.works + q.questions + (can('sales') ? q.receipts : 0)
  const all: { title?: string; items: (NavGroup['items'][number] | false)[] }[] = [
    { items: [{ href: '/ustoz', label: 'Bugun', icon: 'home' }, { href: '/ustoz/tekshirish', label: 'Tekshirish', icon: 'inbox', count: waiting }] },
    { title: 'Oʻqitish', items: [can('content') && { href: '/ustoz/kurslar', label: 'Kurslar', icon: 'book' }, { href: '/ustoz/oquvchilar', label: 'Oʻquvchilar', icon: 'people' }, can('news') && { href: '/ustoz/xabarlar', label: 'Xabarlar', icon: 'send' }] },
    { title: 'Sotuv', items: [can('sales') && { href: '/ustoz/sotuvlar', label: 'Sotuvlar', icon: 'wallet' }, can('sales') && { href: '/ustoz/promokodlar', label: 'Promokodlar', icon: 'ticket' }, can('sales') && { href: '/ustoz/statistika', label: 'Statistika', icon: 'chart' }] },
    { title: 'Maktab', items: [can('school') && { href: '/ustoz/sayt', label: 'Maktab sayti', icon: 'image' }, can('school') && { href: '/ustoz/jamoa', label: 'Jamoa', icon: 'team' }, can('school') && { href: '/ustoz/maktab', label: 'Sozlamalar', icon: 'gear' }] },
  ]
  const groups: NavGroup[] = all.map(g => ({ ...g, items: g.items.filter(i => i !== false) })).filter(g => g.items.length)
  const others = desks.map(d => ({ id: d.school.id, name: d.school.name, role: ROLES[d.role] }))
  const account = <>
    <Link href={`/u/${school.handle}`}><Icon name="eye" size={18} />Maktab sahifasi</Link>
    <DeskSwitch desks={others} current={school.id} />
    <Link href="/kabinet"><Icon name="book" size={18} />Oʻquvchi kabineti</Link>
    <Link href="/ustoz/hisob"><Icon name="team" size={18} />Hisob</Link>
    <form action={logoutAction}><button><Icon name="out" size={18} />Chiqish</button></form>
  </>
  return <div className="desk" style={tint(school.palette)}>
    <aside className="side">
      <div className="schoolcard"><div className="cloth"><Cover fileId={school.logoId} seed={school.name} palette={school.palette} /></div>
        <div><strong>{school.name}</strong><span className="small mute">{role === 'owner' ? user.name : ROLES[role]}</span></div></div>
      <DeskNav groups={groups} label="Ustoz kabineti" />
    </aside>
    <div className="main">
      <div className="bar-top"><Search pages={groups.flatMap(g => g.items)} find={searchDesk} hint="Kurs, dars yoki oʻquvchini toping" /><Bell {...bell} all="/ustoz/bildirishnomalar" /><Menu label="Hisob va maktab">{account}</Menu></div>
      <main className="work">{children}</main>
    </div>
    <MobileNav groups={groups} main={['/ustoz', '/ustoz/tekshirish', '/ustoz/kurslar', '/ustoz/oquvchilar']}><Link href={`/u/${school.handle}`}>Maktab sahifasi</Link><Link href="/kabinet">Oʻquvchi kabineti</Link><Link href="/ustoz/hisob">Hisob</Link></MobileNav>
  </div>
}
