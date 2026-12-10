// Adds an exported exploration, or replaces one already here: `npm run add -- <file.html>`.
// Copies it to explorations/<slug>/index.html, asks for the index entry (title, blurb, tags) and takes a thumbnail.
// Options: --slug <slug> to skip the slug question, --no-thumb to skip the thumbnail.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { stdin, stdout } from 'node:process'
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
import { SLUG, SOURCE, slugify, today } from './lib.mjs'

const args = process.argv.slice(2)
const flag = (name) => {
  const i = args.indexOf(name)
  return i === -1 ? undefined : args.splice(i, 2)[1]
}
const slugArg = flag('--slug')
const noThumb = args.includes('--no-thumb')
const file = args.find((a) => !a.startsWith('--'))
if (!file) {
  console.error('usage: npm run add -- <exported file.html> [--slug <slug>] [--no-thumb]')
  process.exit(1)
}
const source = resolve(file)
if (!existsSync(source)) {
  console.error(`Not found: ${source}`)
  process.exit(1)
}

const html = readFileSync(source, 'utf8')
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(amp|lt|gt|quot|#39|apos);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'" })[e])
const pageTitle = decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '').trim()
const pageBlurb = decode(html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1] ?? '').trim()

// Read answers as a stream of lines (rl.question drops lines that arrive early, e.g. when piped).
const rl = createInterface({ input: stdin })
const lines = rl[Symbol.asyncIterator]()
const ask = async (question, fallback = '') => {
  stdout.write(fallback ? `${question} [${fallback}]: ` : `${question}: `)
  const { value, done } = await lines.next()
  if (done) stdout.write('\n')
  return value?.trim() || fallback
}

let slug = slugArg ?? (await ask('Slug (the URL path)', slugify(pageTitle || source.replace(/^.*[\\/]|\.html?$/gi, ''))))
while (!SLUG.test(slug)) slug = await ask('Slug: lowercase letters, digits and "-" only', slugify(slug))

const dir = join(SOURCE, slug)
const metaPath = join(dir, 'meta.json')
const existing = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : undefined
if (existing) {
  const go = await ask(`"${slug}" exists ("${existing.title}"). Replace its page? (y/n)`, 'y')
  if (!/^y/i.test(go)) {
    rl.close()
    console.log('Nothing changed.')
    process.exit(0)
  }
}

const title = await ask('Title', existing?.title ?? pageTitle)
const blurb = await ask('Blurb (one or two sentences)', existing?.blurb ?? pageBlurb)
const tags = (await ask('Tags (comma separated)', (existing?.tags ?? []).join(', ')))
  .split(',')
  .map((t) => t.trim().toLowerCase())
  .filter(Boolean)
rl.close()

mkdirSync(dir, { recursive: true })
copyFileSync(source, join(dir, 'index.html'))
const meta = { title, blurb, tags, added: existing?.added ?? today(), updated: today() }
if (existing?.unlisted) meta.unlisted = true
writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n')
console.log(`${existing ? 'Updated' : 'Added'} explorations/${slug}/`)

if (!noThumb) {
  try {
    await thumbnail(join(dir, 'index.html'), join(dir, 'thumb.jpg'))
    console.log('Thumbnail saved.')
  } catch (err) {
    console.warn(`No thumbnail (the index shows a placeholder): ${err.message.split('\n')[0]}`)
  }
}
console.log('Next: npm run preview to look, npm run publish to put it online, then commit.')

// A screenshot of the page's first screen, using the Edge (or Chrome) already installed, so no browser download.
async function thumbnail(page, out) {
  const { chromium } = await import('playwright-core')
  let browser
  for (const channel of ['msedge', 'chrome']) {
    try {
      browser = await chromium.launch({ channel })
      break
    } catch {}
  }
  if (!browser) throw new Error('neither Edge nor Chrome could be started')
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.5, colorScheme: 'light' })
    const tab = await context.newPage()
    await tab.goto(pathToFileURL(page).href, { waitUntil: 'load', timeout: 20000 })
    await tab.waitForTimeout(1500) // let intro animations and late rendering settle
    await tab.screenshot({ path: out, type: 'jpeg', quality: 80 })
  } finally {
    await browser.close()
  }
}
