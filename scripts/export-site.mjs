// Keep ordinary Next.js builds intact. This opt-in path also works on Windows.
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
const result = spawnSync(process.execPath, [next, 'build'], {
  env: { ...process.env, PORTFOLIO_STATIC: '1' },
  stdio: 'inherit',
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
