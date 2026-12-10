# Explorations

Interactive single-page explorations, served at **https://explorations.tillmanjr.com** with a generated index (cards with thumbnails, tag filter and search, light and dark).

The site is static files on the notes droplet. Caddy and the droplet setup live in [note-it](https://github.com/tillmanjr/note-it) (`deploy/`). This repo holds the content and the tools. Decisions are recorded in [docs/design.md](docs/design.md).

## Setup (once)

- Node 24 or newer.
- `npm install`. This also turns on the gitleaks pre-commit hook, so install gitleaks first (`winget install Gitleaks.Gitleaks`).
- Thumbnails use the Edge (or Chrome) already installed; nothing is downloaded.
- Publishing uses the `notes_droplet` SSH key (`~/.ssh/notes_droplet`). On this PC, use `npm.cmd` in Windows PowerShell 5.1.

## Adding or updating an exploration

```
npm run add -- C:\path\to\export.html
```

- It asks for a **slug**, which becomes the URL: `explorations.tillmanjr.com/<slug>/`. The default comes from the page's `<title>`.
- Then it asks for a **title**, a **blurb** and **tags**, and takes a thumbnail of the page's first screen.
- Giving an existing slug replaces that page: the URL stays the same, `updated` changes and the old answers become the defaults. Git keeps the old versions.
- Options:
  - `--slug <slug>` skips the slug question.
  - `--no-thumb` skips the thumbnail; the card then shows a placeholder.

Each exploration is a folder:

```
explorations/<slug>/
  index.html   the exported page
  meta.json    { title, blurb, tags, added, updated, unlisted? }
  thumb.jpg    the card image (optional)
```

You can edit `meta.json` by hand. Set `"unlisted": true` to keep a page reachable by its URL but off the index. Any other files in the folder are published with it.

**To remove an exploration,** delete its folder and publish.

## Looking and publishing

| Command | What it does |
|---|---|
| `npm run preview` | Builds and serves the site at http://localhost:5330 |
| `npm run publish` | Builds, uploads over SSH and checks that the live site shows the new build |
| `npm run build` | Just builds `dist/` |

Then commit and push. Publishing and git are separate on purpose: the site never depends on GitHub, and no deploy credential exists anywhere.

## Ports

This project uses the block **5330–5332**. Only 5330, the preview server, is in use.
