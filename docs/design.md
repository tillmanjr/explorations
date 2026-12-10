# Design (2026-12-10)

A public site at `explorations.tillmanjr.com` for Claude explorations exported as single HTML pages, with an index page that looks the same whatever the pages look like.

## Decisions

| Area | Decision |
|---|---|
| Access | Public, with no auth. `"unlisted": true` keeps a page off the index, but anyone with its URL can still open it. |
| Where | This repo holds the content and tools. Serving is in note-it's `deploy/`: a Caddy site block, `/srv/explorations` and the DNS notes. |
| Hosting | The existing notes droplet: Caddy `file_server` over `/srv/explorations/current`. DNS is Cloudflare DNS-only, A/AAAA to the same reserved IPs as `notes`, so Let's Encrypt issues the certificate directly. |
| Isolation | Its own origin, so the explorations' inline and CDN scripts can't reach anything on `notes.` (separate origin, no cookies). There's no CSP, because exported pages rely on inline and CDN scripts. |
| Publishing | A local command, `npm run publish`, uses the existing `notes_droplet` SSH key as `tillman` (SSH is already limited to the home IP). No new credential, no CI deploy key, no build on the droplet. |
| Upload | One SSH connection streams a tar into `releases/<build id>/`, then `current` is switched to it with `mv -T` (atomic). Removed pages disappear, visitors never see a half-copied site, and the newest 3 releases stay for rollback. |
| Verify | Every build stamps `<meta name="build">` into the index. After uploading, publish fetches the live index and checks for that stamp. |
| Updates | Replaced in place at the same URL; `updated` is shown on the card. Old versions live only in git history. |
| Metadata | `npm run add` prompts for it, with defaults from `<title>` and `<meta name="description">`. It's stored in `meta.json` next to the page. |
| Thumbnails | Taken with `playwright-core` driving the installed Edge (or Chrome): 1280×800 at half scale, JPEG. A failed or skipped thumbnail falls back to a lettered placeholder. |
| Index | A static page from `site/index.html`: a card grid sorted newest `updated` first, plus tag chips and search (`site/index.js`). It follows the system light/dark theme, uses no CDN and no web fonts, and has a 404 page. |
| Caching | Caddy sends `Cache-Control: no-cache` (always revalidate with ETag), so an update shows up on the next load. |
| Ports | Block 5330–5332; preview on 5330. |

## Droplet layout

```
/srv/explorations/            tillman:tillman 755
  releases/<YYYYMMDDTHHMMSSZ>/  one per publish, newest 3 kept
  current -> releases/…       Caddy's root
```

**Roll back by hand:**

```
ssh -i ~/.ssh/notes_droplet tillman@notes.tillmanjr.com
ls /srv/explorations/releases
ln -sfn /srv/explorations/releases/<older> /srv/explorations/current.new && mv -T /srv/explorations/current.new /srv/explorations/current
```

## Not done (on purpose)

- Versions kept online.
- Private pages.
- An RSS feed.
- Per-page CSP.

Any of these can be added later without changing the layout.
