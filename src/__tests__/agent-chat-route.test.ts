// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const { single, createCompletion } = vi.hoisted(() => ({ single: vi.fn(), createCompletion: vi.fn() }))

vi.mock('groq-sdk', () => ({
  default: class { chat = { completions: { create: createCompletion } } },
}))
vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ single }) }) }) }),
}))

import { POST } from '@/app/api/agent/chat/route'

const send = () => POST(new NextRequest('http://localhost/api/agent/chat', {
  method: 'POST',
  body: JSON.stringify({ message: 'hola', images: [], history: [], barbershop_id: 'b1' }),
}))

describe('POST /api/agent/chat', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    createCompletion.mockResolvedValue({ choices: [{ message: { content: '¡Hola!' } }] })
  })

  it('con el chat apagado responde 403 y no llama a Groq', async () => {
    single.mockResolvedValue({ data: { name: 'Barber', agent_enabled: false } })
    expect((await send()).status).toBe(403)
    expect(createCompletion).not.toHaveBeenCalled()
  })

  it('con el chat encendido responde', async () => {
    single.mockResolvedValue({ data: { name: 'Barber', agent_enabled: true } })
    const res = await send()
    expect(res.status).toBe(200)
    expect((await res.json()).reply).toContain('¡Hola!')
  })
})
