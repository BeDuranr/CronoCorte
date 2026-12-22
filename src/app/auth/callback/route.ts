import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

// Destino del enlace mágico: canjea el código por una sesión (cookies) y
// manda a '/', que redirige al panel según el rol.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')

  if (code) {
    const supabase = createServerClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL('/', req.url))
    console.error('Auth callback error:', error.message)
  }

  // Enlace vencido, ya usado, o abierto en otro navegador
  return NextResponse.redirect(new URL('/login?error=enlace', req.url))
}
