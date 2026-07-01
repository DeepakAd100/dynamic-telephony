import type { Catalog, DescribeResponse, ProviderConfig, ValidationResult } from '../types'

const BASE = '/telephony/configs'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    let detail: unknown
    try {
      detail = (await res.json())?.detail
    } catch {
      detail = await res.text()
    }
    throw new ApiError(res.status, typeof detail === 'string' ? detail : JSON.stringify(detail))
  }
  return res.json() as Promise<T>
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export const api = {
  list: () => req<{ providers: string[]; configs: Record<string, ProviderConfig> }>(''),
  catalog: () => req<Catalog>('/catalog'),
  get: (provider: string) => req<ProviderConfig>(`/${provider}`),
  describe: (provider: string) => req<DescribeResponse>(`/${provider}/describe`),
  validate: (provider: string, config: ProviderConfig) =>
    req<ValidationResult>(`/${provider}/validate`, { method: 'POST', body: JSON.stringify(config) }),
  save: (provider: string, config: ProviderConfig) =>
    req<{ provider: string; saved: boolean; warnings?: string[] }>(`/${provider}`, {
      method: 'PUT',
      body: JSON.stringify(config),
    }),
  remove: (provider: string) => req<{ deleted: boolean }>(`/${provider}`, { method: 'DELETE' }),
  seed: () => req<{ seeded: string[]; count: number }>('/seed', { method: 'POST' }),
}
