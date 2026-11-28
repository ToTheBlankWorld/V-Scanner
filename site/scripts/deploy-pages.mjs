// Publishes the single-file build to the gh-pages branch.
// Run through `npm run deploy`, which builds first.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const siteDir = resolve(here, '..')
const repoDir = resolve(siteDir, '..')
const builtEntry = join(siteDir, 'dist', 'index.html')
const branch = 'gh-pages'

const git = (args, cwd = repoDir) =>
  execFileSync('git', args, { cwd, stdio: 'inherit' })

const remote = execFileSync('git', ['remote', 'get-url', 'origin'], {
  cwd: repoDir,
  encoding: 'utf8',
}).trim()

const workDir = mkdtempSync(join(tmpdir(), 'vscanner-pages-'))

try {
  try {
    // Normal path: the branch already exists.
    git(
      ['clone', '--quiet', '--depth', '1', '--branch', branch, '--single-branch', remote, workDir],
      siteDir,
    )
  } catch {
    // First publish: start an orphan gh-pages branch from the default branch.
    git(['clone', '--quiet', '--depth', '1', remote, workDir], siteDir)
    git(['checkout', '--orphan', branch], workDir)
    git(['rm', '-rf', '--ignore-unmatch', '.'], workDir)
  }

  copyFileSync(builtEntry, join(workDir, 'index.html'))
  writeFileSync(join(workDir, '.nojekyll'), '')
  git(['add', '-A'], workDir)

  const dirty = execFileSync('git', ['status', '--porcelain'], {
    cwd: workDir,
    encoding: 'utf8',
  }).trim()

  if (!dirty) {
    console.log('gh-pages is already up to date')
  } else {
    git(['commit', '-m', 'deploy: publish project site'], workDir)
    git(['push', 'origin', branch], workDir)
    console.log(`published site to ${remote} (${branch})`)
  }
} finally {
  rmSync(workDir, { recursive: true, force: true })
}
