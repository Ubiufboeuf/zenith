export function readToken (text: string) {
  try {
    const url = new URL(text)
    if (url.pathname.replace(/\/$/, '') !== '/link') return
    return /^#join=([a-f0-9]{48})$/.exec(url.hash)?.[1]
  } catch {
    return
  }
}
