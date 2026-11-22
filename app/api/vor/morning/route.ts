import { NextResponse } from 'next/server'
import { openDmChannel, postEmbedToDiscord } from '@/lib/discord'
import { vorUnauthorized } from '@/lib/vor-api'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 30

const MAX_BODY = 16 * 1024

/**
 * POST — João's morning message. Clot's bridge (the Mac) writes the whole text (greeting, weather, due today,
 * news links) and sends `{ text }`; Vôr DMs it to him (DISCORD_OWNER_ID) as one embed. The website only
 * delivers: it holds the bot token, the bridge holds the content. ?dry=1 checks the request and sends nothing.
 */
export async function POST(req: Request) {
  const denied = vorUnauthorized(req)
  if (denied) return denied

  const raw = await req.text()
  if (raw.length > MAX_BODY) return NextResponse.json({ error: 'Payload too large.' }, { status: 413 })
  let body: { text?: unknown } | null
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  if (!text || text.length > 4000) return NextResponse.json({ error: 'text must be 1 to 4000 characters.' }, { status: 400 })

  if (new URL(req.url).searchParams.get('dry') === '1') return NextResponse.json({ ok: true, dry: true, length: text.length })

  const owner = process.env.DISCORD_OWNER_ID
  if (!owner) return NextResponse.json({ error: 'DISCORD_OWNER_ID is not set.' }, { status: 503 })
  const dm = await openDmChannel(owner)
  if (!dm.ok) return NextResponse.json({ error: dm.error }, { status: 502 })
  const sent = await postEmbedToDiscord(dm.id, { description: text })
  if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: 502 })
  return NextResponse.json({ ok: true, length: text.length })
}
