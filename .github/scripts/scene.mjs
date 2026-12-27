import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const timeZone = 'Europe/Kyiv'
const lviv = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' })

export function sceneAt(date) {
  const hour = Number(lviv.format(date))
  if (hour < 6 || hour >= 21) return 'night'
  if (hour < 10) return 'morning'
  if (hour < 17) return 'day'
  return 'evening'
}

export function syncScenes(markdown, date, log = () => {}) {
  const scene = sceneAt(date)
  log('Lviv time: ' + date.toLocaleString('en-GB', { timeZone }))
  log('Expected scene: ' + scene)
  let output = markdown
  for (const [part, label] of [['desk', 'Header'], ['town', 'Footer']]) {
    const previous = []
    for (const [attr, ext] of [['src', 'svg'], ['srcset', 'webp']]) {
      const asset = './assets/' + part + '-' + scene + '.' + ext
      const re = new RegExp(attr + '="\\./assets/' + part + '-(morning|day|evening|night)\\.' + ext + '"', 'g')
      const matches = [...output.matchAll(re)]
      if (matches.length !== 1) {
        throw new Error(`${label}: expected one ${ext} reference, found ${matches.length}`)
      }
      if (!existsSync(asset)) throw new Error('Missing scene file: ' + asset)
      previous.push(matches[0][1])
      output = output.replace(re, attr + '="' + asset + '"')
    }
    const [svg, webp] = previous
    const before = svg === webp ? svg : `SVG=${svg}, WebP=${webp}`
    const status = before === scene ? `${scene} (unchanged)` : `${before} -> ${scene}`
    log(`${label}: ${status}`)
  }
  return output
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const original = readFileSync('README.md', 'utf8')
  const next = syncScenes(original, new Date(), console.log)
  if (next !== original) writeFileSync('README.md', next)
}
