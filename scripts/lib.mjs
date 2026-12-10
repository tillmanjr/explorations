// Shared helpers: where things live, and reading each exploration's meta.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const SOURCE = join(ROOT, 'explorations')
export const SITE = join(ROOT, 'site')
export const DIST = join(ROOT, 'dist')
export const PREVIEW_PORT = 5330

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const slugify = (text) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')

export const today = () => new Date().toISOString().slice(0, 10)

export const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// Every exploration folder with its metadata. Folders that aren't valid slugs or lack index.html are errors,
// so a typo can't silently drop something from the site.
export function readEntries() {
  if (!existsSync(SOURCE)) return []
  const entries = []
  for (const slug of readdirSync(SOURCE)) {
    const dir = join(SOURCE, slug)
    if (slug.startsWith('.')) continue
    if (!SLUG.test(slug)) throw new Error(`explorations/${slug}: folder names must be lowercase words joined by "-"`)
    if (!existsSync(join(dir, 'index.html'))) throw new Error(`explorations/${slug}: index.html is missing`)
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'))
    if (!meta.title) throw new Error(`explorations/${slug}/meta.json: title is missing`)
    entries.push({
      slug,
      title: meta.title,
      blurb: meta.blurb ?? '',
      tags: meta.tags ?? [],
      added: meta.added,
      updated: meta.updated ?? meta.added,
      unlisted: meta.unlisted === true,
      thumb: existsSync(join(dir, 'thumb.jpg')),
    })
  }
  return entries
}
