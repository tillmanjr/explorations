// Builds and puts the site online at https://explorations.tillmanjr.com: `npm run publish`.
// One SSH connection (the notes_droplet key, which asks for its passphrase) streams dist/ as a tar into a new
// release folder, then the `current` link switches to it in one step, so visitors never see a half-copied site and
// anything removed here disappears there. The newest 3 releases are kept for rolling back by hand (docs/design.md).
import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { build } from './build.mjs'
import { DIST } from './lib.mjs'

const HOST = 'tillman@notes.tillmanjr.com' // same droplet; the known_hosts entry is under this name
const BASE = '/srv/explorations'
const SITE = 'https://explorations.tillmanjr.com/'
const key = join(homedir(), '.ssh', 'notes_droplet')
// Windows' own tar (bsdtar); a GNU tar from Git's tools would read C:\… as a remote host.
const tar = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar'

const { buildId, entries } = build()
if (!/^\d{8}T\d{6}Z$/.test(buildId)) throw new Error(`unexpected build id ${buildId}`)
console.log(`Built ${entries.length} exploration(s); uploading release ${buildId}…`)

const remote = `set -eu
base=${BASE}
rel=$base/releases/${buildId}
mkdir "$rel"
tar -xf - -C "$rel" --no-same-owner --no-same-permissions
chmod -R u=rwX,go=rX "$rel"
ln -sfn "$rel" "$base/current.new"
mv -T "$base/current.new" "$base/current"
cd "$base/releases" && ls -1 | sort | head -n -3 | xargs -r rm -rf --`

const pack = spawn(tar, ['-cf', '-', '-C', DIST, '.'], { stdio: ['ignore', 'pipe', 'inherit'] })
const ssh = spawn('ssh', ['-i', key, '-o', 'IdentitiesOnly=yes', HOST, remote], { stdio: ['pipe', 'inherit', 'inherit'] })
pack.stdout.pipe(ssh.stdin)
const exit = (p) => new Promise((resolve) => p.on('close', resolve))
const [packed, sent] = await Promise.all([exit(pack), exit(ssh)])
if (packed !== 0 || sent !== 0) {
  console.error(`Publish failed (tar exit ${packed}, ssh exit ${sent}). The site still serves the previous release.`)
  process.exit(1)
}

// Check that the live index is this build.
const live = await fetch(SITE, { cache: 'no-store' }).then((r) => r.text()).catch((err) => `fetch failed: ${err.message}`)
if (live.includes(`<meta name="build" content="${buildId}">`)) {
  console.log(`Live: ${SITE}`)
} else {
  console.error(`Uploaded, but ${SITE} doesn't show build ${buildId} yet. Check Caddy on the droplet (docs/design.md).`)
  process.exit(1)
}
