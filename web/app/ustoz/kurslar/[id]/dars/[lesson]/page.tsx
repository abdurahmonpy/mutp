import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LessonEditor } from '@/components/lesson-editor'
import { requireSchool } from '@/lib/auth'
import { openLesson } from '@/lib/core/learning'
import { getDb } from '@/lib/db'

export const metadata: Metadata = { title: 'Darsni tahrirlash' }

export default async function EditLesson({ params }: PageProps<'/ustoz/kurslar/[id]/dars/[lesson]'>) {
  const { user } = await requireSchool()
  const { id, lesson: lid } = await params
  const open = await openLesson(await getDb(), user, Number(lid) || 0)
  if (!open?.isOwner || open.course.id !== Number(id)) notFound()
  const { title, blocks, questions, passPercent, maxAttempts, freePreview } = open.lesson
  return <>
    <div className="row between"><Link href={`/ustoz/kurslar/${id}`} className="mute">{open.course.title}</Link><Link href={`/oqish/${open.course.slug}/${lid}`} target="_blank" className="link small">Oʻquvchi koʻzi bilan</Link></div>
    <LessonEditor key={lid} id={open.lesson.id} courseId={open.course.id} initial={{ title, blocks, questions, passPercent, maxAttempts, freePreview }} />
  </>
}
