/**
 * Dev-only screenshot harness for the project site.
 *
 * Enabled by `VSCANNER_CAPTURE_DIR=<dir>` (never in a packaged build): after
 * the window loads, it walks the real screens against the real engine,
 * triggers the read-only actions that make each screen representative, and
 * writes resized JPEGs. It is not part of the product surface.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { BrowserWindow } from 'electron'
import { app } from 'electron'

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

async function clickButton(window: BrowserWindow, label: string): Promise<boolean> {
  return (await window.webContents.executeJavaScript(
    `(() => {
      const target = [...document.querySelectorAll('button')]
        .find((button) => button.textContent?.trim() === ${JSON.stringify(label)})
      if (!target) return false
      target.click()
      return true
    })()`,
  )) as boolean
}

export async function captureScreens(window: BrowserWindow): Promise<void> {
  const dir = process.env.VSCANNER_CAPTURE_DIR
  if (!dir) return
  mkdirSync(dir, { recursive: true })

  const steps: { id: string; action?: () => Promise<void>; settle?: number }[] = [
    { id: 'dashboard', settle: 1200 },
    {
      id: 'devices',
      action: async () => {
        await clickButton(window, 'List apps')
        await wait(2500)
      },
    },
    {
      id: 'scan',
      action: async () => {
        await clickButton(window, 'Start scan')
        await wait(4500)
      },
    },
    { id: 'reports', settle: 800 },
    { id: 'mirroring', settle: 800 },
    { id: 'doctor', settle: 1200 },
  ]

  await wait(1800) // let the sidecar answer the initial calls
  for (const step of steps) {
    await window.webContents.executeJavaScript(
      `document.querySelector('[data-section="${step.id}"]')?.click()`,
    )
    await wait(700)
    if (step.action) await step.action()
    await wait(step.settle ?? 500)
    const image = await window.webContents.capturePage()
    writeFileSync(
      join(dir, `${step.id}.jpg`),
      image.resize({ width: 1280 }).toJPEG(90),
    )
    process.stderr.write(`[capture] ${step.id}.jpg\n`)
  }
  app.quit()
}
