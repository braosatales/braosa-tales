/**
 * Splits a long message into parts of at most `max` characters, cutting at blank lines first, then at line breaks.
 * Discord plain messages are limited to 2000 characters.
 */
export function splitMessage(text: string, max = 1900): string[] {
  const parts: string[] = []
  let cur = ''
  const push = (s: string) => {
    if (s.trim()) parts.push(s.trim())
  }
  for (const para of text.trim().split(/\n{2,}/)) {
    const lines = para.length > max ? para.split('\n') : [para]
    for (const line of lines) {
      const piece = line.length > max ? line.slice(0, max - 1) + '…' : line
      const sep = lines.length > 1 ? '\n' : '\n\n'
      if (cur && (cur + sep + piece).length > max) {
        push(cur)
        cur = piece
      } else cur = cur ? cur + sep + piece : piece
    }
  }
  push(cur)
  return parts
}
