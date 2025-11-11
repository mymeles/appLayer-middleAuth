'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

function DesktopSignupPageContent() {
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  // Get the state parameter from URL
  const state = searchParams.get('state')

  useEffect(() => {
    // If user is already authenticated, redirect to desktop auth page
    if (user) {
      const params = new URLSearchParams()
      if (state) params.append('state', state)
      router.push(`/auth/desktop${params.toString() ? `?${params.toString()}` : ''}`)
    }
  }, [user, router, state])

  if (user) {
    return null
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div style={{ width: '400px', maxWidth: '90%' }}>
        {/* Info Banner */}
        <div className="aol-panel p-3 mb-4" style={{ background: '#FFFF00' }}>
          <p style={{ fontSize: '10px' }} className="font-bold text-center">
            🖥️ Creating Account for Dayad Desktop
          </p>
        </div>

        {/* Sign Up Window */}
        <div className="aol-window mb-3">
          <div className="aol-title-bar">
            Create Your Dayad Account
          </div>
          <div className="p-6">
            <div className="text-center mb-4">
              <h2 className="text-lg font-bold mb-1">
                Get Started with Dayad!
              </h2>
              <p style={{ fontSize: '11px' }}>
                Create an account to use the desktop application
              </p>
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
              redirectTo={typeof window !== 'undefined' ? `${window.location.origin}/auth/desktop/callback` : '/auth/desktop/callback'}
              view="sign_up"
              showLinks={false}
            />
          </div>
        </div>

        <div className="text-center">
          <p style={{ fontSize: '11px', color: '#000' }}>
            Already have an account?{' '}
            <a 
              href={`/auth/desktop${state ? `?state=${state}` : ''}`}
              className="aol-link"
            >
              Sign in here!
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function DesktopSignupPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <DesktopSignupPageContent />
    </Suspense>
  )
}

