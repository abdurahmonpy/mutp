import Link from 'next/link'
import { headers } from 'next/headers'
import { SampleQuiz, SchoolMaker } from '@/components/landing'
import { CourseCard, Footer, Header } from '@/components/ui'
import { catalog } from '@/lib/queries'

export default async function Home() {
  const [courses, host] = [await catalog({ limit: 6 }), (await headers()).get('host') ?? '']
  return <>
    <Header />
    <main>
      <SchoolMaker host={host} />

      <section className="page sec split">
        <div>
          <h2>Pul platformada ushlanib qolmaydi</h2>
          <p className="lead mute">Oʻquvchi kurs narxini kartangizga oʻtkazadi va chekni yuklaydi. Siz pul tushganini koʻrib, bitta tugma bilan kursni ochasiz.</p>
        </div>
        <div className="panel stack" aria-label="Namuna: ustoz kabinetidagi chek">
          <div className="row between"><strong>Yangi chek</strong><span className="tag warn">Tekshirishni kutmoqda</span></div>
          <div className="row between" style={{ alignItems: 'baseline' }}>
            <div><p>Madina Karimova</p><p className="mute small">Grammatika asoslari, “Ustoz bilan” tarifi</p></div>
            <span className="price big">450 000 soʻm</span>
          </div>
          <div className="row" aria-hidden><span className="btn sm">Tasdiqlash</span><span className="btn line sm">Rad etish</span></div>
        </div>
      </section>

      <section className="page sec split">
        <div>
          <h2>Test oʻzi tekshiradi, insho sizga keladi</h2>
          <p className="lead mute">Darsga video, matn, audio va fayl qoʻying. Yetti xil savol bor: oltitasini tizim tekshiradi, batafsil javobni esa siz baholaysiz.</p>
          <p className="mute">Mana ikkitasi, oʻzingiz yechib koʻring.</p>
        </div>
        <div className="panel"><SampleQuiz /></div>
      </section>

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
          <details><summary>Darslarni tartib bilan ochsa boʻladimi?</summary><p>Ha. Kurs sozlamasida yoqsangiz, oʻquvchi oldingi darsni tugatmaguncha keyingisi ochilmaydi. Testli dars belgilangan foizdan oʻtganda tugaydi.</p></details>
        </div>
      </section>
    </main>
    <Footer />
  </>
}
