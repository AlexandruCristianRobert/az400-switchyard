// A browser may seek through an already downloaded audio/video file.
// Ignore multiple or unfamiliar units. A valid but empty range is 416.
export function byteRange(header,size) {
  const match=/^bytes=(\d*)-(\d*)$/i.exec((header||'').trim())
  if(!match||(!match[1]&&!match[2])) return null
  const from=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
  const to=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from>=size||to<from) return {status:416}
  return {status:206,from,to,length:to-from+1}
}
