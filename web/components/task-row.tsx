import Link from 'next/link'
import type { Task, TaskState } from '@/lib/core/cabinet'
import { Icon } from './icons'

export const TASK_STATES: Record<TaskState, [string, string]> = { retry: ['warn', 'Qayta urining'], todo: ['brand', 'Kutmoqda'], waiting: ['', 'Ustoz tekshirmoqda'], failed: ['bad', 'Urinish tugagan'], done: ['ok', 'Topshirilgan'] }
export const TaskRow = ({ t }: { t: Task }) => <li>
  <span className={`job ${t.state}`} aria-hidden><Icon name={t.state === 'done' ? 'check' : t.state === 'waiting' ? 'clock' : t.state === 'retry' ? 'undo' : 'quiz'} size={20} /></span>
  <div className="grow stack tight"><Link href={`/oqish/${t.slug}/${t.lessonId}`} className="main-link">{t.title}</Link>
    <p className="mute small">{t.course}{t.score !== null && `. Eng yaxshi natija ${t.score}%`}{t.left !== null && t.state !== 'done' && t.state !== 'failed' && `. ${t.left} ta urinish qoldi`}</p>
    {t.comment && t.state !== 'done' && <p className="quote small">{t.comment}</p>}</div>
  <span className={`tag ${TASK_STATES[t.state][0]}`}>{TASK_STATES[t.state][1]}</span></li>
