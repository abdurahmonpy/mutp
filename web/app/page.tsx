import Link from 'next/link'
import { headers } from 'next/headers'
import { LoomDemo, MoneyDemo, SampleQuiz, SchoolMaker } from '@/components/landing'
import { Silk } from '@/components/silk'
import { CourseCard, Footer, Header } from '@/components/ui'
import { catalog } from '@/lib/queries'

export default async function Home() {
  const [courses, host] = [await catalog({ limit: 6 }), (await headers()).get('host') ?? '']
  return <>
    <Header over />
    <main>
      <SchoolMaker host={host} />

      <section className="page sec money">
        <div className="stack">
          <h2>Pul platformada ushlanib qolmaydi</h2>
          <p className="lead mute">Oʻquvchi kurs narxini kartangizga oʻtkazadi va chekni yuklaydi. Siz pul tushganini koʻrib, bitta tugma bilan kursni ochasiz.</p>
        </div>
        <MoneyDemo />
      </section>

      <section className="page sec split">
        <div>
          <h2>Test oʻzi tekshiradi, insho sizga keladi</h2>
          <p className="lead mute">Darsga video, matn, audio va fayl qoʻying. Sakkiz xil savol bor: oltitasini tizim tekshiradi, yozma javob va fayl topshiriqni siz baholaysiz.</p>
          <p className="mute">Mana ikkitasi, oʻzingiz yechib koʻring.</p>
        </div>
        <div className="panel"><SampleQuiz /></div>
      </section>

      <div className="sec"><LoomDemo /></div>

      <section className="page sec split">
        <h2>Kurs chiqqandan keyingi ishlar ham shu yerda</h2>
        <dl className="does">
          <div><dt>Kim toʻxtab qolganini koʻrasiz</dt><dd>Har darsni nechta oʻquvchi tugatgani va kim bir haftadan beri kirmagani kabinetda turadi. Ularga bir tugma bilan xabar yozasiz.</dd></div>
          <div><dt>Qaysi kanal sotayotganini bilasiz</dt><dd>Telegram, Instagram va YouTube uchun alohida havola oling. Har biridan nechta odam kirib, nechtasi toʻlaganini solishtirasiz.</dd></div>
          <div><dt>Guruh yigʻasiz</dt><dd>Hamma bir kunda boshlaydigan guruh oching, darslar jadval bilan ochilsin. Promokod va kirish muddatini ham oʻzingiz belgilaysiz.</dd></div>
          <div><dt>Yordamchini qoʻshasiz</dt><dd>Kurator topshiriqlarni tekshiradi, menejer sotuvni yuritadi. Karta va sozlamalar faqat sizda qoladi.</dd></div>
        </dl>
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
