// Runs Vitest from the folder's real path. On Windows, VS Code opens it as "d:\" while Node
// loads files from "D:\", and Vitest cannot start when the two differ.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'

const root = realpathSync.native(join(import.meta.dirname, '..'))
const args = process.argv.slice(2)
const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs')
const { status } = spawnSync(process.execPath, [vitest, ...(args.length ? args : ['run'])], { cwd: root, stdio: 'inherit' })
process.exit(status ?? 1)
