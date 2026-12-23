import type { Metadata } from 'next'
import Link from 'next/link'
import { logoutAction } from '@/app/actions'
import { searchMine } from './actions'
import { Bell, DeskNav, MobileNav, Search, type NavGroup } from '@/components/desk'
import { Icon } from '@/components/icons'
import { Menu } from '@/components/overlay'
import { Cover, tint } from '@/components/ui'
import { currentUser, myDesks } from '@/lib/auth'
import { myOverview, myPalette } from '@/lib/cabinet'
import { bellItems } from '@/lib/queries'

export const metadata: Metadata = { title: { default: 'Kabinetim', template: '%s | Ustozxona' }, robots: 'noindex' }

export default async function CabinetLayout({ children }: LayoutProps<'/kabinet'>) {
  if (!(await currentUser())) return children // sahifaning o'zi kirishga yuboradi va qaytadigan manzilni biladi
  const { user, tasks, streak } = await myOverview()
  const [bell, desks] = await Promise.all([bellItems(user.id), myDesks()])
  const color = myPalette(user.id), school = desks.length > 0
  const groups: NavGroup[] = [
    { items: [{ href: '/kabinet', label: 'Bosh sahifa', icon: 'home' }, { href: '/kabinet/kurslar', label: 'Kurslarim', icon: 'book' },
      { href: '/kabinet/topshiriqlar', label: 'Topshiriqlar', icon: 'check', count: tasks.filter(t => t.state === 'todo' || t.state === 'retry').length }, { href: '/kabinet/jadval', label: 'Jadval', icon: 'calendar' }] },
    { title: 'Natijam', items: [{ href: '/kabinet/natijalar', label: 'Baholar', icon: 'chart' }, { href: '/kabinet/konspekt', label: 'Konspektlar', icon: 'text' }, { href: '/kabinet/savollar', label: 'Savollarim', icon: 'quiz' }, { href: '/kabinet/sertifikatlar', label: 'Sertifikatlar', icon: 'award' }] },
    { title: 'Hisob', items: [{ href: '/kabinet/tolovlar', label: 'Toʻlovlar', icon: 'wallet' }, { href: '/kabinet/profil', label: 'Profil', icon: 'gear' }] },
  ]
  return <div className="desk cab" style={tint(color)}>
    <aside className="side">
      <div className="schoolcard"><div className="cloth"><Cover seed={user.name} palette={color} /></div>
        <div><strong>{user.name}</strong><span className="small mute">{streak > 1 ? `${streak} kundan beri uzluksiz` : 'Oʻquvchi'}</span></div></div>
      <DeskNav groups={groups} label="Oʻquvchi kabineti" />
      <div className="side-end"><Link href="/kurslar"><Icon name="search" size={18} />Yangi kurs topish</Link>{school && <Link href="/ustoz"><Icon name="right" size={18} />Maktabimga oʻtish</Link>}</div>
    </aside>
    <div className="main">
      <div className="bar-top"><Search pages={groups.flatMap(g => g.items)} find={searchMine} hint="Dars yoki konspektni toping" /><Bell {...bell} all="/kabinet/xabarlar" /><Menu label="Hisob">
        <Link href="/kabinet/profil"><Icon name="gear" size={18} />Profil</Link>{school && <Link href="/ustoz"><Icon name="right" size={18} />Maktabim</Link>}
        <form action={logoutAction}><button><Icon name="out" size={18} />Chiqish</button></form></Menu></div>
      <main className="work">{children}</main>
    </div>
    <MobileNav groups={groups} main={['/kabinet', '/kabinet/kurslar', '/kabinet/topshiriqlar', '/kabinet/jadval']}><Link href="/kurslar">Yangi kurs topish</Link><Link href="/kabinet/xabarlar">Bildirishnomalar</Link>{school && <Link href="/ustoz">Maktabim</Link>}</MobileNav>
  </div>
}
