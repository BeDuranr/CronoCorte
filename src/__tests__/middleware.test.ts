// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const state = vi.hoisted(() => ({ user: null as any, role: null as string | null, refresh: false }))

vi.mock('@supabase/ssr', () => ({
  createServerClient: (_u: string, _k: string, { cookies }: any) => ({
    auth: {
      getUser: async () => {
        if (state.refresh) cookies.setAll([{ name: 'sb-token', value: 'nuevo', options: { path: '/' } }])
        return { data: { user: state.user } }
      },
    },
    from: () => ({ select: () => ({ eq: () => ({
      single: async () => ({ data: state.role ? { role: state.role } : null }),
    }) }) }),
  }),
}))

import { middleware } from '@/middleware'

const visit = async (path: string) => {
  const res = await middleware(new NextRequest(`http://localhost${path}`))
  const location = res.headers.get('location')
  return { res, to: location && new URL(location).pathname }
}

describe('middleware', () => {
  beforeEach(() => { state.user = null; state.role = null; state.refresh = false })

  it.each(['/dashboard', '/dashboard/servicios', '/agenda', '/onboarding'])(
    'sin sesión, %s va al login', async path => {
      expect((await visit(path)).to).toBe('/login')
    })

  it('manda a cada rol a su panel', async () => {
    state.user = { id: 'u1' }
    state.role = 'worker'
    expect((await visit('/dashboard/servicios')).to).toBe('/agenda')
    expect((await visit('/agenda')).to).toBeNull()
    state.role = 'admin'
    expect((await visit('/agenda')).to).toBe('/dashboard')
    expect((await visit('/dashboard')).to).toBeNull()
  })

  it('no redirige si el perfil no se pudo leer', async () => {
    state.user = { id: 'u1' }
    expect((await visit('/dashboard')).to).toBeNull()
    expect((await visit('/agenda')).to).toBeNull()
  })

  it('conserva las cookies refrescadas al redirigir', async () => {
    state.user = { id: 'u1' }; state.role = 'worker'; state.refresh = true
    const { res } = await visit('/dashboard')
    expect(res.cookies.get('sb-token')?.value).toBe('nuevo')
  })
})
