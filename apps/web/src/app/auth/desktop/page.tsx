'use client'

import { useEffect, useState, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

function DesktopAuthPageContent() {
  const { user, session } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [redirecting, setRedirecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Get the state parameter from URL (used to prevent CSRF)
  const state = searchParams.get('state')
  const liteLLMKey = searchParams.get('litellm_key')
  const returnUrl = searchParams.get('return_url') || 'dayad://auth/callback'

  // Check if this is a localhost callback (for testing)
  const isLocalhost = returnUrl.startsWith('http://localhost') || returnUrl.startsWith('http://127.0.0.1')

  const handleDesktopRedirect = useCallback(async () => {
    if (!session) return

    setRedirecting(true)

    try {
      // Get a fresh access token
      const { data: { session: freshSession }, error } = await supabase.auth.getSession()

      if (error || !freshSession) {
        setError('Failed to get session. Please try again.')
        setRedirecting(false)
        return
      }

      // Always ensure we have a LiteLLM key
      // Priority: 1) URL param, 2) Fetch from DB, 3) Provision new one
      let keyToUse = liteLLMKey

      if (!keyToUse) {
        try {
          // Try to get existing key or provision a new one
          const response = await fetch('/api/litellm/ensure-key', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${freshSession.access_token}`,
              'Content-Type': 'application/json'
            }
          })

          if (response.ok) {
            const data = await response.json()
            keyToUse = data.key
          } else {
            console.error('Failed to ensure LiteLLM key:', await response.text())
          }
        } catch (err) {
          console.error('Failed to ensure LiteLLM key:', err)
          // Continue without key - user can still authenticate
        }
      }

      // Build the redirect URL with tokens
      const params = new URLSearchParams({
        access_token: freshSession.access_token,
        refresh_token: freshSession.refresh_token,
        expires_at: freshSession.expires_at?.toString() || '',
        user_id: freshSession.user.id,
        email: freshSession.user.email || '',
      })

      // Add state if provided (for CSRF protection)
      if (state) {
        params.append('state', state)
      }
      if (keyToUse) {
        params.append('litellm_key', keyToUse)
      } else {
        console.warn('No LiteLLM key available for desktop auth')
      }

      const desktopUrl = `${returnUrl}?${params.toString()}`

      // Try to redirect to desktop app or localhost
      if (isLocalhost) {
        // For localhost testing, redirect directly
        window.location.href = desktopUrl
      } else {
        // For custom protocol, try to open and show instructions
        window.location.href = desktopUrl
      }

      // Show success message after a delay
      setTimeout(() => {
        setRedirecting(false)
      }, 2000)
    } catch (err) {
      console.error('Error redirecting to desktop:', err)
      setError('Failed to redirect to desktop app. Please try again.')
      setRedirecting(false)
    }
  }, [session, state, liteLLMKey, returnUrl, isLocalhost])

  useEffect(() => {
    // If user is already authenticated, redirect to desktop app
    // The handleDesktopRedirect function will fetch the key if not in URL params
    if (user && session) {
      handleDesktopRedirect()
    }
  }, [user, session, handleDesktopRedirect])

  if (redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="aol-window" style={{ width: '400px', maxWidth: '90%' }}>
          <div className="aol-title-bar">Redirecting to Desktop App</div>
          <div className="p-6 text-center" style={{ background: 'white' }}>
            <div className="text-6xl mb-4">🚀</div>
            <h2 className="font-bold mb-2" style={{ fontSize: '16px' }}>
              Authentication Successful!
            </h2>
            <p style={{ fontSize: '11px' }} className="mb-4">
              Redirecting you back to Dayad Desktop...
            </p>
            <div className="aol-panel p-3 mb-4">
              <p style={{ fontSize: '10px' }}>
                If the app doesn&apos;t open automatically, please return to the desktop application.
              </p>
            </div>
            <button
              onClick={() => router.push('/dashboard')}
              className="aol-button"
            >
              Go to Web Dashboard Instead
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="aol-window" style={{ width: '400px', maxWidth: '90%' }}>
          <div className="aol-title-bar">Authentication Error</div>
          <div className="p-6 text-center" style={{ background: 'white' }}>
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="font-bold mb-2" style={{ fontSize: '16px' }}>
              Something Went Wrong
            </h2>
            <p style={{ fontSize: '11px' }} className="mb-4">
              {error}
            </p>
            <div className="space-y-2">
              <button
                onClick={() => {
                  setError(null)
                  window.location.reload()
                }}
                className="aol-button aol-button-primary w-full"
              >
                Try Again
              </button>
              <button
                onClick={() => router.push('/dashboard')}
                className="aol-button w-full"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div style={{ width: '400px', maxWidth: '90%' }}>
        {/* Info Banner */}
        <div className="aol-panel p-3 mb-4" style={{ background: '#FFFF00' }}>
          <p style={{ fontSize: '10px' }} className="font-bold text-center">
            🖥️ Authenticating for Dayad Desktop
          </p>
          {liteLLMKey && (
            <p style={{ fontSize: '10px' }} className="text-center mt-1">
              🔒 A secure gateway key was provisioned for your desktop app.
            </p>
          )}
        </div>

        {/* Auth Window */}
        <div className="aol-window mb-3">
          <div className="aol-title-bar">
            Sign In to Dayad Desktop
          </div>
          <div className="p-6">
            <div className="text-center mb-4">
              <h2 className="text-lg font-bold mb-1">
                Welcome to Dayad!
              </h2>
              <p style={{ fontSize: '11px' }}>
                Sign in to connect your desktop application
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
              view="sign_in"
              showLinks={true}
            />
          </div>
        </div>

        <div className="text-center">
          <p style={{ fontSize: '11px', color: '#000' }}>
            Don&apos;t have an account?{' '}
            <a 
              href={`/auth/desktop/signup${state ? `?state=${state}` : ''}`}
              className="aol-link"
            >
              Sign up here!
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function DesktopAuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <DesktopAuthPageContent />
    </Suspense>
  )
}
