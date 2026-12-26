import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const kyiv = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Kyiv', hour: '2-digit', hourCycle: 'h23'
})

export function sceneAt(date) {
  const hour = Number(kyiv.format(date))
  if (hour < 6 || hour >= 21) return 'night'
  if (hour < 10) return 'morning'
  if (hour < 17) return 'day'
  return 'evening'
}

export function syncScenes(markdown, date) {
  const scene = sceneAt(date)
  let output = markdown
  for (const part of ['desk', 'town']) {
    for (const [attr, ext] of [['src', 'svg'], ['srcset', 'webp']]) {
      const asset = './assets/' + part + '-' + scene + '.' + ext
      const re = new RegExp(attr + '="\\./assets/' + part + '-(morning|day|evening|night)\\.' + ext + '"', 'g')
      if (output.match(re)?.length !== 1 || !existsSync(asset)) {
        throw new Error('Expected one scene and an existing file for ' + asset)
      }
      output = output.replace(re, attr + '="' + asset + '"')
    }
  }
  return output

}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const original = readFileSync('README.md', 'utf8')
  const next = syncScenes(original, new Date())
  if (next !== original) writeFileSync('README.md', next)
}
