// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { apiClient, ApiError } from '../client'

// Node v22+ defines `localStorage` as an experimental global that is `undefined`.
// We stub it so jsdom's implementation is used consistently.
const localStorageMock = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { store = {} },
  }
})()

describe('apiClient', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    vi.stubGlobal('localStorage', localStorageMock)
    localStorageMock.clear()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('sends GET by default', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 })
    )
    const result = await apiClient('/health')
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/health'),
      expect.objectContaining({ method: 'GET' })
    )
    expect(result).toEqual({ ok: true })
  })

  it('attaches Authorization header when auth=true and token exists', async () => {
    localStorage.setItem('senna_token', 'test-jwt')
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 })
    )
    await apiClient('/my/profile', { auth: true })
    const [, opts] = vi.mocked(fetch).mock.calls[0]
    expect((opts as RequestInit).headers).toMatchObject({ Authorization: 'Bearer test-jwt' })
  })

  it('throws ApiError on non-2xx response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'invalid credentials' }), { status: 401 })
    )
    await expect(apiClient('/auth/login')).rejects.toThrow(ApiError)
  })

  it('returns undefined on 204', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(null, { status: 204 })
    )
    const result = await apiClient('/my/vehicles/123', { method: 'DELETE', auth: true })
    expect(result).toBeUndefined()
  })
})
