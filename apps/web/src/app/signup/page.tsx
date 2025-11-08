'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

export default function SignupPage() {
  const { user } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Redirect to dashboard if already logged in
    if (user) {
      router.push('/dashboard')
    }
  }, [user, router])

  if (user) {
    return null // or a loading spinner
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* AppLayer AI Logo */}
        <div className="text-center mb-4">
          <div className="aol-logo mb-1">AppLayer AI</div>
          <div className="aol-tagline">API Authentication Platform</div>
        </div>

        {/* Sign Up Window */}
        <div className="aol-window mb-3">
          <div className="aol-title-bar">
            Create Your AppLayer AI Account
          </div>
          <div className="p-6">
            <div className="text-center mb-4">
              <h2 className="text-lg font-bold mb-1">
                Join AppLayer AI Today!
              </h2>
              <p style={{ fontSize: '11px' }}>
                Get started with $10 free
              </p>
            </div>

            <div className="aol-mail-notice mb-4">
              ✉️ You&apos;ve Got $10 Free!
            </div>

            <Auth
              supabaseClient={supabase}
              appearance={{
                theme: ThemeSupa,
                variables: {
                  default: {
                    colors: {
                      brand: '#0066CC',
                      brandAccent: '#003D7A',
                    },
                  },
                },
                className: {
                  button: 'aol-button aol-button-primary',
                  input: 'aol-input',
                },
              }}
              providers={[]}
              redirectTo={typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback'}
              view="sign_up"
              showLinks={false}
            />
          </div>
        </div>

        <div className="text-center">
          <p style={{ fontSize: '11px', color: '#000' }}>
            Already have an account?{' '}
            <a href="/login" className="aol-link">
              Sign in here!
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
