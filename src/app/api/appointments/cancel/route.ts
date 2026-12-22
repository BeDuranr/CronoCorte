import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { isCancelWindowClosed } from '@/lib/utils'

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json()
    if (!token) {
      return NextResponse.json({ message: 'Token requerido' }, { status: 400 })
    }

    const supabase = createAdminClient()

    // Buscar la cita por cancel_token (el token base corresponde a la cita principal)
    const { data: appt, error: fetchError } = await supabase
      .from('appointments')
      .select('id, status, starts_at, booking_group_id, barbershops(cancel_policy)')
      .eq('cancel_token', token)
      .single()

    if (fetchError || !appt) {
      return NextResponse.json({ message: 'Cita no encontrada' }, { status: 404 })
    }

    if (appt.status === 'cancelled') {
      return NextResponse.json({ message: 'La cita ya fue cancelada' }, { status: 400 })
    }

    if (new Date(appt.starts_at) < new Date()) {
      return NextResponse.json({ message: 'La cita ya pasó y no puede cancelarse' }, { status: 400 })
    }

    // La página ya oculta el botón fuera de plazo, pero puede haber quedado
    // abierta o llamarse a la API directamente: la regla se aplica aquí.
    const policy = (appt.barbershops as any)?.cancel_policy
    if (isCancelWindowClosed(policy, new Date(appt.starts_at))) {
      return NextResponse.json({ message: 'El plazo para cancelar esta cita ya venció' }, { status: 403 })
    }

    // Si la cita pertenece a un grupo, cancelar todo el grupo de una vez.
    // Si no, cancelar solo esta cita.
    if (appt.booking_group_id) {
      const { error: groupError } = await supabase
        .from('appointments')
        .update({ status: 'cancelled' })
        .eq('booking_group_id', appt.booking_group_id)
        .not('status', 'eq', 'cancelled')

      if (groupError) throw groupError
    } else {
      const { error: updateError } = await supabase
        .from('appointments')
        .update({ status: 'cancelled' })
        .eq('id', appt.id)

      if (updateError) throw updateError
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Cancel error:', err)
    return NextResponse.json({ message: err.message || 'Error interno' }, { status: 500 })
  }
}
