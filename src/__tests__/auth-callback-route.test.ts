// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { NextRequest } from 'next/server'

const exchange = vi.hoisted(() => vi.fn())
vi.mock('@/lib/supabase/server', () => ({
  createServerClient: () => ({ auth: { exchangeCodeForSession: exchange } }),
}))

import { GET } from '@/app/auth/callback/route'

const call = async (query: string) =>
  (await GET(new NextRequest(`http://localhost/auth/callback${query}`))).headers.get('location')

describe('GET /auth/callback', () => {
  it('canjea el código y entra a la app', async () => {
    exchange.mockResolvedValueOnce({ error: null })
    expect(await call('?code=abc')).toBe('http://localhost/')
    expect(exchange).toHaveBeenCalledWith('abc')
  })

  it('vuelve al login si el código no sirve o no viene', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    exchange.mockResolvedValueOnce({ error: { message: 'expired' } })
    expect(await call('?code=viejo')).toBe('http://localhost/login?error=enlace')
    expect(await call('?error=access_denied')).toBe('http://localhost/login?error=enlace')
  })
})
