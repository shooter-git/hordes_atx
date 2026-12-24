// Offline release hygiene. Report the file and class of finding, never its contents.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { strict as assert } from 'node:assert'

const checks = [
  ['user directory', /(?:\/home\/[\w.-]+\/|\/Users\/[^/\n]+\/|[a-z]:\\+Users\\+)/i],
  ['personal email', /@(?:gmail|yahoo|outlook)\.com\b/i],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY/],
  [
    'access token',
    /(?:github_pat_\w{12,}|gh[psoaru]_[a-zA-Z0-9]{20,}|\bAKIA[A-Z0-9]{16}\b|sk-[\w-]{28,}|Bearer [\w.-]{14,})/,
  ],
  [
    'credential in URL',
    /(?:https?:\/\/[^\s/:]+:[^\s/]+@|[?&](?:access_token|token|api_key)=[\w.-]{5,})/i,
  ],
  // Home, office and Tailscale networks: whose machines these are is nobody's business.
  [
    'private network address',
    /(?<![\w.])(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d{1,3}\.\d{1,3}(?![\w.]*\d)/,
  ],
  ['private network name', /[\w-]+\.ts\.net\b/i],
]
// Names of one's own servers can't be listed here, where everyone reads them:
// one to a line in a file outside the project.
const terms = process.env.ATX_PRIVATE_TERMS ?? join(homedir(), '.config/hordes-atx/private-terms.txt')
if (existsSync(terms))
  for (const term of readFileSync(terms, 'utf8').split('\n').map((a) => a.trim()).filter(Boolean))
    checks.push(['private term', new RegExp('(?<!\\w)' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\w)', 'i')])
const failures = []
const check = (file, data) => {
  for (const [kind, pattern] of checks) if (pattern.test(data)) failures.push({ file, kind })
}
function scan(file, release) {
  if (!existsSync(file) || !lstatSync(file).isFile()) {
    failures.push({ file, kind: 'unexpected file type' })
    return
  }
  if (
    /^(?:\.env|\.npmrc|\.git)|\.(?:pem|key|p12|pfx)$/i.test(basename(file)) &&
    !file.endsWith('.gitignore') &&
    !file.endsWith('.gitattributes')
  )
    failures.push({ file, kind: 'private configuration' })
  if (release && /(?:\.map$|[/\\]\.\w)/i.test(file))
    failures.push({ file, kind: 'source map or hidden file' })
  const bytes = readFileSync(file)
  const data = bytes.toString('latin1')
  check(file, data)
  if (release && /\.m?js$/.test(file)) {
    for (const [encoded] of data.matchAll(/AGFzbQ[A-Za-z0-9+/]{100,}={0,2}/g)) {
      const binary = Buffer.from(encoded, 'base64')
      const upstream = readFileSync('node_modules/@dimforge/rapier3d-compat/dist/rapier_wasm3d_bg.wasm')
      // Only the exact installed dependency may keep its upstream CI build path.
      const text = binary.toString('latin1')
      check(file, binary.equals(upstream) ? text.replaceAll('/home/' + 'runner/', '') : text)
    }
  }
}
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
for (const file of files) if (existsSync(file)) scan(file, false)
const release = readdirSync('dist', { recursive: true, withFileTypes: true }).filter(
  (f) => !f.isDirectory()
)
assert.ok(release.length)
for (const f of release) scan(join(f.parentPath, f.name), true)
assert.deepEqual(failures, [])
console.log(
  'Offline privacy scan passed for',
  files.length,
  'project and',
  release.length,
  'build files.'
)
