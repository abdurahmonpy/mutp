import Link from 'next/link'
import { headers } from 'next/headers'
import { Bento } from '@/components/bento'
import { LoomDemo, SchoolMaker } from '@/components/landing'
import { Silk } from '@/components/silk'
import { Stage, type Thing } from '@/components/stage'
import { Tour } from '@/components/tour'
import { CourseCard, Footer, Header } from '@/components/ui'
import { catalog } from '@/lib/queries'

const THINGS: Thing[] = [
  { shape: 'kitob', palette: 'nil', seed: 'Til', at: [.47, .02], slim: [.02, -.36], size: 1.25, turn: [.12, -.5, .1] },
  { shape: 'qalam', palette: 'firuza', at: [.2, .42], slim: [-.62, -.08], turn: [0, .2, -.75] },
  { shape: 'doppi', palette: 'tun', at: [.74, .4], slim: [.56, -.02], size: 1.1, turn: [.55, .4, -.12] },
  { shape: 'anor', palette: 'anor', at: [.2, -.5], slim: [-.56, -.7], turn: [.25, 0, .16] },
  { shape: 'piyola', palette: 'nil', at: [.72, -.5], slim: [.56, -.72], size: 1.1, turn: [.42, .3, .14] },
  { shape: 'galtak', palette: 'anor', at: [.93, -.08], slim: [0, -.92], size: .9, turn: [.2, 0, -.3] },
]

export default async function Home() {
  const [courses, host] = [await catalog({ limit: 6 }), (await headers()).get('host') ?? '']
  return <>
    <Header over />
    <main>
      <SchoolMaker host={host} />

      <section className="sec twosides"><div className="page">
        <h2>Siz tugmani bosasiz, oʻquvchida natija chiqadi</h2>
        <Tour />
      </div></section>

      <section className="page sec all">
        <div className="all-head"><h2>Alohida bot, jadval va Excel kerak emas</h2><p className="lead mute">Kurs sotish va oʻqitishga kerakli ishlar bitta kabinetga yigʻilgan. Bularning hammasi hozir ishlaydi.</p></div>
        <Bento />
      </section>

      <section className="bazar sec">
        <Stage things={THINGS} />
        <div className="page"><h2>Nimani bilsangiz, shuni oʻrgating</h2><p className="lead">Til, matematika, tikuvchilik, oshpazlik. Video, matn va topshiriq bilan oʻtsa boʻladigan har qanday darsga joy bor.</p><Link href="/kurslar" className="btn">Kurslarni koʻrish</Link></div>
      </section>

      <LoomDemo />

      {courses.length > 0 && <section className="page sec stack loose">
        <div className="row between"><h2>Hozir sotuvdagi kurslar</h2><Link href="/kurslar" className="link">Hammasini koʻrish</Link></div>
        <div className="courses">{courses.map(c => <CourseCard key={c.id} c={c} />)}</div>
      </section>}

      <section className="page sec split">
        <h2>Boshlashdan oldin soʻraladigan savollar</h2>
        <div className="faq">
          <details><summary>Toʻlov oʻtganini kim tekshiradi?</summary><p>Siz. Chek rasmi dalil emas, shuning uchun tasdiqlashdan oldin bank ilovangizda pul tushganini koʻring. Pul kelmagan boʻlsa, chekni sababi bilan rad etasiz.</p></details>
          <details><summary>Karta raqamimni hamma koʻradimi?</summary><p>Yoʻq. Uni faqat hisobiga kirgan va kursni olmoqchi boʻlgan oʻquvchi toʻlov sahifasida koʻradi.</p></details>
          <details><summary>Videolarimni qayerga joylayman?</summary><p>Faylni toʻgʻridan-toʻgʻri darsga yuklang (500 MB gacha) yoki YouTube va Vimeo havolasini qoʻying. Yuklangan video faqat kursga yozilganlarga ochiladi.</p></details>
          <details><summary>Oldingi oʻquvchilarimni koʻchirsam boʻladimi?</summary><p>Ha. Exceldagi telefon va ismlarni nusxalab, kabinetga qoʻying. Hisobi borlarga kurs darhol, qolganlarga shu raqam bilan roʻyxatdan oʻtganda ochiladi.</p></details>
          <details><summary>Darslarni tartib bilan ochsa boʻladimi?</summary><p>Ha. “Narx va kirish” boʻlimida yoqsangiz, oʻquvchi oldingi darsni tugatmaguncha keyingisi ochilmaydi. Testli dars belgilangan foizdan oʻtganda tugaydi.</p></details>
        </div>
      </section>

      <section className="closing">
        <Silk mode="field" seed="Ustozxona" palette="anor" />
        <div className="paper"><h2>Birinchi kursingizni bugun joylang</h2><p className="lead mute">Maktab ochish bepul. Birinchi darsni yozib, sahifangizni bezab koʻring.</p><Link href="/maktab-ochish" className="btn big">Maktab ochish</Link></div>
      </section>
    </main>
    <Footer />
  </>
}
