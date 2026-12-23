import 'server-only'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, open, rm } from 'node:fs/promises'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { UserError } from './errors.ts'
import { tooBig } from './file-rules.ts'

const dir = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? '.data/files')
const pathOf = (id: string) => path.join(/*turbopackIgnore: true*/ dir(), id)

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
      done(size > max ? tooBig(max) : null, chunk)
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
