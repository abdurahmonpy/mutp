import type { ReactNode } from 'react'
import { embedUrl, type Block } from '@/lib/blocks'
import { Player } from './player'

/** **qalin**, *qiya* va "- " ro'yxat. HTML sifatida hech narsa kiritilmaydi. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/).map((p, i) =>
    p.startsWith('**') && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong> : /^\*[^*]+\*$/.test(p) ? <em key={i}>{p.slice(1, -1)}</em> : p)
}
export function RichText({ text }: { text: string }) {
  return text.split(/\n{2,}/).map((para, i) => {
    const lines = para.split('\n')
    if (lines.every(l => /^- /.test(l))) return <ul key={i}>{lines.map((l, k) => <li key={k}>{inline(l.slice(2))}</li>)}</ul>
    return <p key={i}>{lines.map((l, k) => <span key={k}>{k > 0 && <br />}{inline(l)}</span>)}</p>
  })
}

export function LessonBody({ blocks, mark }: { blocks: Block[]; mark?: string }) {
  return <div className="body">{blocks.map((b, i) => {
    switch (b.type) {
      case 'heading': return <h2 key={i}>{b.text}</h2>
      case 'text': return <RichText key={i} text={b.text} />
      case 'image': return <img key={i} src={b.url} alt="" loading="lazy" />
      case 'audio': return <audio key={i} src={b.url} controls preload="metadata" />
      case 'video': {
        const src = embedUrl(b.url)
        const video = src ? <iframe key={i} src={src} title="Dars videosi" allow={mark ? 'encrypted-media' : 'fullscreen; picture-in-picture; encrypted-media'} allowFullScreen={!mark} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
          : <video key={i} src={b.url} controls controlsList={mark ? 'nodownload nofullscreen' : 'nodownload'} disablePictureInPicture={!!mark} preload="metadata" playsInline />
        return mark ? <Player key={i} mark={mark}>{video}</Player> : video
      }
      case 'file': return <a key={i} className="filelink" href={b.url} target="_blank" rel="noopener"><span>{b.text}</span><span className="mute">Ochish</span></a>
      case 'button': return <p key={i}><a className="btn" href={b.url} target="_blank" rel="noopener noreferrer">{b.text}</a></p>
    }
  })}</div>
}
