// Builds the site into dist/: the index page, the 404 page, and each exploration at /<slug>/.
// `npm run build`; preview and publish run it first.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { DIST, SITE, SOURCE, escapeHtml, readEntries } from './lib.mjs'

export function build({ buildId = new Date().toISOString().replace(/[-:]|\.\d+/g, '') } = {}) {
  const entries = readEntries().sort((a, b) => b.updated.localeCompare(a.updated) || a.title.localeCompare(b.title))
  rmSync(DIST, { recursive: true, force: true })
  mkdirSync(DIST, { recursive: true })

  for (const e of entries) {
    const out = join(DIST, e.slug)
    mkdirSync(out)
    // Everything in the folder but meta.json, so an exploration can bring its own files along.
    cpSync(join(SOURCE, e.slug), out, { recursive: true, filter: (src) => !src.endsWith('meta.json') })
  }
  for (const asset of ['style.css', 'index.js', '404.html', 'favicon.svg']) cpSync(join(SITE, asset), join(DIST, asset))

  const listed = entries.filter((e) => !e.unlisted)
  const tags = [...new Set(listed.flatMap((e) => e.tags))].sort()
  const template = readFileSync(join(SITE, 'index.html'), 'utf8')
  const fill = {
    build: buildId,
    count: `${listed.length} exploration${listed.length === 1 ? '' : 's'}`,
    tags: tags.map((t) => `<button type="button" class="chip" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join(''),
    cards: listed.map(card).join('\n') || '<p class="empty">Nothing here yet.</p>',
  }
  const html = template.replace(/\{\{(\w+)\}\}/g, (_, key) => fill[key])
  writeFileSync(join(DIST, 'index.html'), html)
  return { buildId, entries }
}

const date = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })

function card(e) {
  const search = [e.title, e.blurb, ...e.tags].join(' ').toLowerCase()
  const thumb = e.thumb
    ? `<img src="${e.slug}/thumb.jpg" alt="" loading="lazy" width="640" height="400">`
    : `<span class="placeholder" aria-hidden="true">${escapeHtml(e.title.slice(0, 1).toUpperCase())}</span>`
  const when =
    e.updated !== e.added
      ? `<time datetime="${e.updated}">Updated ${date(e.updated)}</time>`
      : `<time datetime="${e.added}">${date(e.added)}</time>`
  return `<a class="card" href="${e.slug}/" data-tags="${escapeHtml(e.tags.join('|'))}" data-search="${escapeHtml(search)}">
  <div class="thumb">${thumb}</div>
  <div class="body">
    <h2>${escapeHtml(e.title)}</h2>
    ${e.blurb ? `<p>${escapeHtml(e.blurb)}</p>` : ''}
    <div class="meta">${when}${e.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
  </div>
</a>`
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { entries } = build()
  const unlisted = entries.filter((e) => e.unlisted).length
  console.log(`Built dist/ with ${entries.length} exploration(s)${unlisted ? `, ${unlisted} unlisted` : ''}.`)
}
