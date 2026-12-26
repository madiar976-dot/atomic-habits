// Рисует иконки приложения: node scripts/icons.mjs
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body) >>> 0, body.length + 4)
  return out
}
const segment = (px, py, [ax, ay], [bx, by]) => {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay))
}
const CHECK = [[0.31, 0.51], [0.44, 0.64], [0.69, 0.37]]

function png(size, { bg, fg }) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / size
      const py = (y + 0.5) / size
      const dist = Math.min(segment(px, py, CHECK[0], CHECK[1]), segment(px, py, CHECK[1], CHECK[2]))
      const a = Math.max(0, Math.min(1, (0.05 - dist) * size + 0.5))
      const o = y * (size * 4 + 1) + 1 + x * 4
      if (bg) [0, 1, 2].forEach((i) => (raw[o + i] = Math.round(bg[i] + (fg[i] - bg[i]) * a)))
      else fg.forEach((v, i) => (raw[o + i] = v))
      raw[o + 3] = bg ? 255 : Math.round(a * 255)
    }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(size, 0)
  head.writeUInt32BE(size, 4)
  head.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
const app = { bg: [16, 185, 129], fg: [2, 44, 34] }
writeFileSync('public/icon-192.png', png(192, app))
writeFileSync('public/icon-512.png', png(512, app))
writeFileSync('public/apple-touch-icon.png', png(180, app))
writeFileSync('public/badge-96.png', png(96, { fg: [255, 255, 255] }))
