import { describe, it, expect } from 'vitest'
import { decodeJwt, isTokenExpired } from '../jwt'

describe('decodeJwt', () => {
  const makeToken = (payload: object) => {
    const encoded = btoa(JSON.stringify(payload))
    return `header.${encoded}.signature`
  }

  it('decodes a valid JWT payload', () => {
    const payload = { user_id: 'abc', user_type: 'individual', exp: 9999999999 }
    expect(decodeJwt(makeToken(payload))).toMatchObject(payload)
  })

  it('returns null for malformed token', () => {
    expect(decodeJwt('not-a-jwt')).toBeNull()
  })
})

describe('isTokenExpired', () => {
  it('returns true for past expiry', () => {
    expect(isTokenExpired({ exp: 1 } as never)).toBe(true)
  })

  it('returns false for future expiry', () => {
    expect(isTokenExpired({ exp: 9999999999 } as never)).toBe(false)
  })
})
