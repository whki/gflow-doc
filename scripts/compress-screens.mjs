// 压缩文档站截图：大图转 webp 并降到展示尺寸，缩小线上加载体积
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(path.join('D:/github/gflow-project', 'package.json'))
const sharp = require('sharp')

const root = path.dirname(fileURLToPath(import.meta.url)) // gflow-doc/scripts
const docs = path.resolve(root, '..', 'docs')

// [源文件, 目标文件, 目标宽度]
const jobs = [
  ['public/images/screens/m-im-dingtalk.jpg', 'public/images/screens/m-im-dingtalk.webp', 585],
  ['public/images/screens/m-im-wecom.jpg', 'public/images/screens/m-im-wecom.webp', 585],
  ['public/images/screens/m-im-feishu.jpg', 'public/images/screens/m-im-feishu.webp', 585],
  ['public/images/screens/d-im.png', 'public/images/screens/d-im.webp', 1600],
  ['public/screenshots/im-list-wecom.jpg', 'public/screenshots/im-list-wecom.webp', 1100],
  ['public/screenshots/im-bindings.png', 'public/screenshots/im-bindings.webp', 1100],
  ['public/screenshots/im-card-feishu.jpg', 'public/screenshots/im-card-feishu.webp', 1100],
  ['public/screenshots/im-card-wecom.jpg', 'public/screenshots/im-card-wecom.webp', 1100],
  ['public/screenshots/im-card-dingtalk.jpg', 'public/screenshots/im-card-dingtalk.webp', 1100],
  ['public/screenshots/im-landing.png', 'public/screenshots/im-landing.webp', 1100],
  ['public/screenshots/im-config.png', 'public/screenshots/im-config.webp', 1100],
]

for (const [src, dst, width] of jobs) {
  const inPath = path.join(docs, src)
  const outPath = path.join(docs, dst)
  const meta = await sharp(inPath).metadata()
  const outWidth = Math.min(width, meta.width)
  await sharp(inPath).resize({ width: outWidth }).webp({ quality: 80 }).toFile(outPath)
  const fs = await import('node:fs')
  const before = fs.statSync(inPath).size
  const after = fs.statSync(outPath).size
  console.log(`${src} ${meta.width}x${meta.height} ${(before / 1024).toFixed(0)}KB -> ${dst} ${outWidth}x? ${(after / 1024).toFixed(0)}KB`)
}
