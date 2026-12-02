import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
function decodePNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not png')
  let pos = 8, w, h, bit, color, interlace, idat = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8)
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bit = data[8]; color = data[9]; interlace = data[12] }
    else if (type === 'IDAT') idat.push(data)
    pos += 12 + len
  }
  if (interlace !== 0) throw new Error('interlace unsupported')
  const bpp = color === 6 ? 4 : color === 2 ? 3 : 1
  const raw = inflateSync(Buffer.concat(idat))
  const stride = w * bpp
  const out = Buffer.alloc(h * stride)
  let o = 0
  for (let y = 0; y < h; y++) {
    const f = raw[o]; o++
    const line = raw.subarray(o, o + stride); o += stride
    const prev = y ? out.subarray((y - 1) * stride, y * stride) : null
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0
      const b = prev ? prev[x] : 0
      const c = prev && x >= bpp ? prev[x - bpp] : 0
      let v = line[x]
      if (f === 1) v = (v + a) & 255
      else if (f === 2) v = (v + b) & 255
      else if (f === 3) v = (v + ((a + b) >> 1)) & 255
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255 }
      out[y * stride + x] = v
    }
  }
  return { w, h, bpp, data: out }
}
for (const f of ['p2-0540.png','p2-0580.png','p2-0680.png','p2-0740.png','p2-0860.png','p2-0910.png']) {
  const { w, h, bpp, data } = decodePNG(readFileSync('qa/portrait-out/' + f))
  let sumR = 0, sumG = 0, sumB = 0, n = 0, opaque = 0
  for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) {
    const i = (y * w + x) * bpp
    if (bpp === 4 && data[i + 3] < 128) continue
    sumR += data[i]; sumG += data[i + 1]; sumB += data[i + 2]; n++; opaque++
  }
  console.log(f, 'n', n, 'avgRGB', (sumR / n).toFixed(0), (sumG / n).toFixed(0), (sumB / n).toFixed(0))
}
