/**
 * Engine backend: owns the Python JSON-RPC sidecar child process.
 *
 * Launch resolution:
 * - packaged: resources/backend/vscanner-bridge.exe (shipped by electron-builder
 *   extraResources, compiled by packaging_backend/build_backend.py);
 * - development: `py -3.12 -m vscanner.bridge` (or VSCANNER_PYTHON) run from the
 *   repository root so the `vscanner` package is importable;
 * - VSCANNER_BRIDGE_CMD overrides both (used by tests and the smoke check).
 *
 * The renderer never sees this process: requests arrive over IPC, responses go
 * back with the same id, and `job.event` notifications are fanned out to
 * subscribers (the main process forwards them to the window).
 */
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface, type Interface } from 'node:readline'

import { app } from 'electron'

export type JobEventPayload = {
  category: 'started' | 'progress' | 'log' | 'finding' | 'snapshot' | 'terminal'
  event: Record<string, unknown>
}

export type BackendStatus = {
  state: 'starting' | 'ready' | 'stopped' | 'error'
  detail: string
}

export class RpcError extends Error {
  readonly code: number
  readonly data: Record<string, unknown>

  constructor(message: string, code: number, data: Record<string, unknown> = {}) {
    super(message)
    this.name = 'RpcError'
    this.code = code
    this.data = data
  }
}

type Pending = {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  timer: NodeJS.Timeout
}

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000

export class EngineBackend {
  private child: ChildProcessWithoutNullStreams | null = null
  private reader: Interface | null = null
  private nextId = 1
  private pending = new Map<number, Pending>()
  private jobListeners = new Set<(payload: JobEventPayload) => void>()
  private statusListeners = new Set<(status: BackendStatus) => void>()
  private stderrTail: string[] = []
  private status: BackendStatus = { state: 'stopped', detail: 'not started' }
  private disposed = false

  // ------------------------------------------------------------------ #
  // lifecycle
  // ------------------------------------------------------------------ #

  ensureStarted(): void {
    if (this.disposed || (this.child && this.child.exitCode === null)) return
    const { command, args, cwd } = this.resolveCommand()
    this.setStatus('starting', `${command} ${args.join(' ')}`)
    try {
      const child = spawn(command, args, {
        cwd,
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      })
      this.child = child
      this.reader = createInterface({ input: child.stdout })
      this.reader.on('line', (line) => this.handleLine(line))
      child.stderr.setEncoding('utf-8')
      child.stderr.on('data', (chunk: string) => {
        this.stderrTail.push(chunk)
        if (this.stderrTail.length > 50) this.stderrTail.shift()
        process.stderr.write(`[vscanner-bridge] ${chunk}`)
      })
      child.on('spawn', () => this.setStatus('ready', 'engine sidecar running'))
      child.on('error', (error) => {
        this.failAll(new RpcError(`engine sidecar failed to start: ${error.message}`, -32099))
        this.setStatus('error', error.message)
      })
      child.on('exit', (code, signal) => {
        const detail = `engine sidecar exited (code=${code ?? 'null'}, signal=${signal ?? 'none'})`
        this.failAll(new RpcError(detail, -32099))
        this.child = null
        this.reader = null
        if (!this.disposed) this.setStatus('stopped', detail)
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.setStatus('error', message)
      throw new RpcError(`could not launch the engine sidecar: ${message}`, -32099)
    }
  }

  private resolveCommand(): { command: string; args: string[]; cwd: string } {
    const override = process.env.VSCANNER_BRIDGE_CMD
    if (override) {
      return { command: override, args: [], cwd: process.cwd() }
    }
    const packaged = join(process.resourcesPath, 'backend', 'vscanner-bridge.exe')
    if (app.isPackaged && existsSync(packaged)) {
      return { command: packaged, args: [], cwd: join(process.resourcesPath, 'backend') }
    }
    const repoRoot = join(app.getAppPath(), '..')
    const python = process.env.VSCANNER_PYTHON || 'py'
    const args = python === 'py' ? ['-3.12', '-m', 'vscanner.bridge'] : ['-m', 'vscanner.bridge']
    return { command: python, args, cwd: repoRoot }
  }

  dispose(): void {
    this.disposed = true
    this.reader?.close()
    this.reader = null
    if (this.child && this.child.exitCode === null) {
      this.child.kill()
    }
    this.child = null
    this.failAll(new RpcError('engine sidecar shut down', -32099))
    this.setStatus('stopped', 'disposed')
  }

  // ------------------------------------------------------------------ #
  // requests
  // ------------------------------------------------------------------ #

  invoke(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    this.ensureStarted()
    const child = this.child
    if (!child || !child.stdin.writable) {
      return Promise.reject(new RpcError('engine sidecar is not running', -32099))
    }
    const id = this.nextId++
    const payload = JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new RpcError(`request timed out: ${method}`, -32098))
      }, DEFAULT_TIMEOUT_MS)
      this.pending.set(id, { resolve, reject, timer })
      child.stdin.write(payload, (error) => {
        if (error) {
          this.pending.delete(id)
          clearTimeout(timer)
          reject(new RpcError(`could not write to the engine sidecar: ${error.message}`, -32099))
        }
      })
    })
  }

  private handleLine(line: string): void {
    if (!line.trim()) return
    let message: Record<string, unknown>
    try {
      message = JSON.parse(line) as Record<string, unknown>
    } catch {
      return // non-protocol noise is ignored; stdout belongs to the protocol
    }
    if (message.method === 'job.event') {
      const payload = message.params as JobEventPayload
      for (const listener of this.jobListeners) listener(payload)
      return
    }
    const id = message.id
    if (typeof id !== 'number') return
    const pending = this.pending.get(id)
    if (!pending) return
    this.pending.delete(id)
    clearTimeout(pending.timer)
    const error = message.error as
      | { code?: number; message?: string; data?: Record<string, unknown> }
      | undefined
    if (error) {
      pending.reject(
        new RpcError(error.message ?? 'engine request failed', error.code ?? -32000, error.data ?? {}),
      )
    } else {
      pending.resolve(message.result)
    }
  }

  private failAll(error: Error): void {
    for (const [, pending] of this.pending) {
      clearTimeout(pending.timer)
      pending.reject(error)
    }
    this.pending.clear()
  }

  // ------------------------------------------------------------------ #
  // subscriptions
  // ------------------------------------------------------------------ #

  onJobEvent(listener: (payload: JobEventPayload) => void): () => void {
    this.jobListeners.add(listener)
    return () => this.jobListeners.delete(listener)
  }

  onStatus(listener: (status: BackendStatus) => void): () => void {
    this.statusListeners.add(listener)
    return () => this.statusListeners.delete(listener)
  }

  currentStatus(): BackendStatus {
    return this.status
  }

  stderr(): string {
    return this.stderrTail.join('')
  }

  private setStatus(state: BackendStatus['state'], detail: string): void {
    this.status = { state, detail }
    for (const listener of this.statusListeners) listener(this.status)
  }
}
