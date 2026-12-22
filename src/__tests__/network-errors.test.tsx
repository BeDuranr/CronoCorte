import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('animejs', () => ({ animate: () => ({ pause: () => {} }), stagger: () => 0 }))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({}) }))

import { BookingFlow } from '@/app/[slug]/booking-flow'
import { ChatWidget } from '@/components/chat-widget'

const fetchMock = vi.fn()
beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => vi.unstubAllGlobals())

describe('disponibilidad', () => {
  it('si falla la consulta no ofrece horas, y reintentar las carga', async () => {
    const user = userEvent.setup()
    render(
      <BookingFlow
        barbershop={{ id: 'b', name: 'Barber Club', slug: 'barber', description: null, address: null,
          phone: null, instagram: null, logo_url: null, transfer_info: null }}
        services={[{ id: 's', name: 'Corte', duration_minutes: 60, price: 10000 }]}
        workers={[{ id: 'w', name: 'Ana', specialty: null, avatar_url: null }]}
        availability={[0, 1, 2, 3, 4, 5, 6].map(d => ({ day_of_week: d, start_time: '10:00', end_time: '14:00' }))}
        overrides={[]}
      />
    )
    await user.click(screen.getByText('Corte'))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) })
    const days = screen.getAllByRole('button').filter(b => /^(lu|ma|mi|ju|vi|s[aá]|do)\d+$/i.test(b.textContent ?? ''))
    await user.click(days[5])
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar')
    expect(screen.queryByRole('button', { name: '10:00' })).toBeNull()

    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ occupied: [] }) })
    await user.click(screen.getByRole('button', { name: /reintentar/i }))
    expect(await screen.findByRole('button', { name: '10:00' })).toBeEnabled()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('chat', () => {
  it('se puede volver a escribir después de un error de red', async () => {
    const user = userEvent.setup()
    fetchMock.mockRejectedValueOnce(new Error('sin red'))
    render(<ChatWidget barbershopId="b" barbershopSlug="barber" />)
    await user.click(screen.getByRole('button', { name: 'Asistente de cortes' }))
    await user.type(screen.getByPlaceholderText(/escribe/i), 'hola{Enter}')
    expect(await screen.findByText(/hubo un problema/i)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Analizando...')).toBeNull())
  })
})
