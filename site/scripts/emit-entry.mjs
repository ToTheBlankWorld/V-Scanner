// Copies the single-file build to the project root so the site has a stable,
// double-clickable entry point.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const built = resolve(here, '..', 'dist', 'index.html')
const entry = resolve(here, '..', 'index.html')

mkdirSync(dirname(entry), { recursive: true })
copyFileSync(built, entry)
console.log('entry written: index.html')
