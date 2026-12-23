import { UserError } from './errors.ts'

export type Block =
  | { type: 'heading'; text: string }
  | { type: 'text'; text: string }
  | { type: 'video' | 'audio' | 'image'; url: string }
  | { type: 'file' | 'button'; url: string; text: string }

export const BLOCKS: Record<Block['type'], string> = {
  heading: 'Sarlavha', text: 'Matn', video: 'Video', audio: 'Audio', image: 'Rasm', file: 'Fayl', button: 'Tugma',
}

export const FILE_URL = /^\/f\/([0-9a-f-]{36})$/

function link(value: unknown) {
  const url = typeof value === 'string' ? value.trim().slice(0, 500) : ''
  if (FILE_URL.test(url)) return url
  if (URL.canParse(url) && new URL(url).protocol === 'https:') return url
  throw new UserError('Blokka fayl yuklang yoki https:// bilan boshlanadigan havola qoʻying.')
}

export function cleanBlocks(input: unknown): Block[] {
  if (!Array.isArray(input) || input.length > 80) throw new UserError('Darsda koʻpi bilan 80 ta blok boʻladi.')
  return input.flatMap((b): Block[] => {
    const text = typeof b?.text === 'string' ? b.text.trim() : ''
    switch (b?.type) {
      case 'heading': return text ? [{ type: 'heading', text: text.slice(0, 200) }] : []
      case 'text': return text ? [{ type: 'text', text: text.slice(0, 20_000) }] : []
      case 'video': case 'audio': case 'image': return [{ type: b.type, url: link(b.url) }]
      case 'file': case 'button': return [{ type: b.type, url: link(b.url), text: text.slice(0, 100) || 'Ochish' }]
      default: throw new UserError('Nomaʼlum blok turi.')
    }
  })
}

/** YouTube va Vimeo havolasi uchun pleyer manzili; boshqa havolalar uchun null. */
export function embedUrl(url: string): string | null {
  if (!URL.canParse(url)) return null
  const u = new URL(url)
  const host = u.hostname.replace(/^(www|m)\./, '')
  let id: string | null | undefined
  if (host === 'youtu.be') id = u.pathname.slice(1)
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com')
    id = u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
  else if (host === 'vimeo.com') {
    const v = u.pathname.match(/^\/(\d+)/)?.[1]
    return v ? `https://player.vimeo.com/video/${v}` : null
  }
  return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null
}
