import { LoginForm } from './login-form'
import { CronoLogo } from '@/components/crono-logo'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Iniciar sesión' }

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-[rgb(var(--bg))] py-10 sm:py-0">

      {/* Logo centrado arriba */}
      <div className="mb-10 flex justify-center">
        <CronoLogo size="lg" />
      </div>

      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-[rgb(var(--fg))] mb-1">Bienvenido de vuelta</h1>
        <p className="text-sm text-[rgb(var(--fg-secondary))] mb-8">
          Ingresa a tu cuenta para gestionar tu barbería.
        </p>

        {searchParams.error === 'enlace' && (
          <p role="alert" className="mb-5 rounded-xl border border-brand-red/20 bg-brand-red/5 px-4 py-3 text-sm text-[rgb(var(--fg))]">
            El enlace venció, ya se usó o se abrió en otro navegador. Pide uno nuevo y ábrelo en este mismo navegador.
          </p>
        )}

        <LoginForm />

        <p className="mt-6 text-center text-sm text-[rgb(var(--fg-secondary))]">
          ¿No tienes cuenta?{' '}
          <a href="/register" className="text-brand-red hover:text-brand-red-dark font-medium transition-colors">
            Crea tu barbería gratis
          </a>
        </p>
      </div>
    </div>
  )
}
