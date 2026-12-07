/** Typed wrapper over the preload IPC surface. */

export class EngineError extends Error {
  readonly code: number
  readonly data: Record<string, unknown>

  constructor(message: string, code: number, data: Record<string, unknown> = {}) {
    super(message)
    this.name = 'EngineError'
    this.code = code
    this.data = data
  }
}

export async function invoke<T = unknown>(
  method: string,
  params: Record<string, unknown> = {},
): Promise<T> {
  const response = await window.vscanner.invoke(method, params)
  if (!response.ok) {
    throw new EngineError(response.error.message, response.error.code, response.error.data)
  }
  return response.result as T
}

export function errorMessage(error: unknown): string {
  if (error instanceof EngineError) {
    const kind = error.data?.kind
    return kind ? `${error.message} (${String(kind)})` : error.message
  }
  return error instanceof Error ? error.message : String(error)
}
