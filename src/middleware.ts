import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// OJO: con carpeta src/, Next solo detecta este archivo dentro de src/.
// Solo corre en las rutas privadas del matcher (y en '/', que lee la sesión).
// Todo lo demás es público: /[slug], /cancelar/[token], /accept-invite, etc.
export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options?: any }[]) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Redirige conservando las cookies de sesión recién refrescadas
  const redirectTo = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url))
    supabaseResponse.cookies.getAll().forEach(cookie => response.cookies.set(cookie))
    return response
  }

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // '/' decide su propio destino en page.tsx
  if (pathname === '/') return supabaseResponse

  // Sin sesión → al login
  if (!user) return redirectTo('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  // Cada rol a su panel. Se compara con el rol contrario (no con "distinto de")
  // para no entrar en un bucle de redirecciones si el perfil no se pudo leer.
  const isWorkerPath = pathname.startsWith('/agenda')
  if (!isWorkerPath && profile?.role === 'worker') return redirectTo('/agenda')
  if (isWorkerPath && profile?.role === 'admin') return redirectTo('/dashboard')

  return supabaseResponse
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/agenda/:path*', '/onboarding/:path*'],
}
