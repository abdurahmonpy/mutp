import 'server-only'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, open, rm } from 'node:fs/promises'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { UserError } from './errors.ts'

const dir = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? '.data/files')
const pathOf = (id: string) => path.join(/*turbopackIgnore: true*/ dir(), id)

// HTML va SVG ataylab yo'q: ular sayt nomidan skript ishga tushirishi mumkin
const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav',
  pdf: 'application/pdf', zip: 'application/zip', txt: 'text/plain; charset=utf-8',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}
const MB = 1024 * 1024

export function checkType(name: string, access: 'public' | 'course' | 'receipt') {
  const mime = TYPES[name.split('.').pop()?.toLowerCase() ?? '']
  const image = mime?.startsWith('image/')
  if (!mime || (access === 'public' && !image) || (access === 'receipt' && !image && mime !== 'application/pdf'))
    throw new UserError(access === 'receipt' ? 'Chek JPG, PNG, WEBP yoki PDF boʻlsin.' : access === 'public' ? 'JPG, PNG yoki WEBP rasm tanlang.' : 'Bu turdagi faylni yuklab boʻlmaydi.')
  const max = access === 'receipt' ? 8 * MB : image ? 10 * MB : mime.startsWith('video/') ? 500 * MB : 50 * MB
  return { mime, max }
}

const starts = (b: Buffer, at: number, s: string) => b.subarray(at, at + s.length).toString('latin1') === s
function looksRight(b: Buffer, mime: string) {
  switch (mime) {
    case 'image/jpeg': return b[0] === 0xff && b[1] === 0xd8
    case 'image/png': return starts(b, 1, 'PNG')
    case 'image/gif': return starts(b, 0, 'GIF8')
    case 'image/webp': return starts(b, 0, 'RIFF') && starts(b, 8, 'WEBP')
    case 'application/pdf': return starts(b, 0, '%PDF-')
    default: return true
  }
}

/** Faylni oqim bilan diskka yozadi, hajm chegarasidan oshsa to'xtatadi. */
export async function saveFile(id: string, body: ReadableStream, mime: string, max: number) {
  await mkdir(dir(), { recursive: true })
  let size = 0
  const meter = new Transform({
    transform(chunk, _, done) {
      size += chunk.length
      done(size > max ? new UserError(`Fayl ${Math.round(max / MB)} MB dan oshmasin.`) : null, chunk)
    },
  })
  try {
    await pipeline(Readable.fromWeb(body as never), meter, createWriteStream(pathOf(id), { flags: 'wx' }))
    const f = await open(pathOf(id))
    const head = Buffer.alloc(16)
    await f.read(head, 0, 16, 0).finally(() => f.close())
    if (!size || !looksRight(head, mime)) throw new UserError('Fayl buzilgan yoki turi boshqa.')
  } catch (e) {
    await rm(pathOf(id), { force: true })
    throw e
  }
  return size
}

export const readFile = (id: string, range?: { start: number; end: number }) =>
  Readable.toWeb(createReadStream(pathOf(id), range)) as ReadableStream
