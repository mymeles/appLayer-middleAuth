'use client'

import { useEffect, useState, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface Profile {
  display_name: string | null
  plan: string
  created_at: string
}

interface AccountBalance {
  balance_usd: number
}

interface Subscription {
  status: string | null
  current_period_end: string | null
}

function DashboardPageContent() {
  const { user, loading, signOut } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [balance, setBalance] = useState<AccountBalance | null>(null)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [dataLoading, setDataLoading] = useState(true)
  const [showSuccessPopup, setShowSuccessPopup] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState<string | null>(null)

  const loadUserData = useCallback(async () => {
    if (!user) return

    try {
      // Load profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setProfile(profileData)

      // Load account balance
      const { data: balanceData } = await supabase
        .from('account_balance')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setBalance(balanceData)

      // Load subscription
      const { data: subscriptionData } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setSubscription(subscriptionData)
    } catch (error) {
      console.error('Error loading user data:', error)
    } finally {
      setDataLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadUserData()
    }
  }, [user, loadUserData])

  // Check for payment success
  useEffect(() => {
    const sessionId = searchParams.get('session_id')
    const amount = searchParams.get('amount')

    if (sessionId && amount) {
      // Show success popup
      setPaymentAmount(amount)
      setShowSuccessPopup(true)

      // Wait 2 seconds for webhook to process, then refresh balance
      setTimeout(() => {
        loadUserData()
      }, 2000)

      // Clean up URL
      router.replace('/dashboard', { scroll: false })
    }
  }, [searchParams, router, loadUserData])

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Success Popup */}
      {showSuccessPopup && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0, 0, 0, 0.5)' }}
          onClick={() => setShowSuccessPopup(false)}
        >
          <div
            className="aol-window"
            style={{ width: '400px', maxWidth: '90%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aol-title-bar flex justify-between items-center">
              <span>Payment Successful</span>
              <button
                onClick={() => setShowSuccessPopup(false)}
                className="aol-button"
                style={{ padding: '0 6px', minWidth: '20px' }}
              >
                ✕
              </button>
            </div>
            <div className="p-6 text-center" style={{ background: 'white' }}>
              <div className="text-6xl mb-4">✅</div>
              <h2 className="font-bold mb-2" style={{ fontSize: '16px' }}>
                Payment Successful!
              </h2>
              {paymentAmount && (
                <p className="mb-4" style={{ fontSize: '12px' }}>
                  <span className="font-bold" style={{ fontSize: '24px', color: '#008000' }}>
                    ${paymentAmount}
                  </span>
                  <br />
                  has been added to your account
                </p>
              )}
              <p style={{ fontSize: '11px' }} className="mb-4">
                Your balance has been updated and is ready to use.
              </p>
              <button
                onClick={() => setShowSuccessPopup(false)}
                className="aol-button aol-button-primary"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="aol-nav">
        <div className="max-w-7xl mx-auto px-2">
          <div className="flex justify-between items-center" style={{ height: '32px' }}>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: '12px', fontWeight: 'bold' }}>AppLayer AI</span>
            </div>
            <button
              onClick={signOut}
              className="aol-button"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Welcome Section */}
        <div className="aol-window mb-4">
          <div className="aol-title-bar">
            AppLayer AI - Dashboard
          </div>
          <div className="p-4" style={{ background: 'white' }}>
            <h2 className="font-bold mb-1" style={{ fontSize: '14px' }}>
              Welcome back, {profile?.display_name || user.email}!
            </h2>
            <p style={{ fontSize: '11px' }}>
              Here&apos;s an overview of your account
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          {/* Plan Card */}
          <div className="aol-panel">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold" style={{ fontSize: '11px' }}>Current Plan</h3>
              <span>📋</span>
            </div>
            <p className="text-xl font-bold capitalize">{profile?.plan || 'Free'}</p>
            {subscription?.status && (
              <p style={{ fontSize: '10px' }} className="mt-1">
                Status: <span className="capitalize">{subscription.status}</span>
              </p>
            )}
          </div>

          {/* Balance Card */}
          <div className="aol-panel">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold" style={{ fontSize: '11px' }}>Account Balance</h3>
              <span>💰</span>
            </div>
            <p className="text-xl font-bold">
              {dataLoading ? '...' : `$${(balance?.balance_usd || 0).toFixed(2)}`}
            </p>
            <p style={{ fontSize: '10px' }} className="mt-1">
              Available balance
            </p>
          </div>

          {/* Account Card */}
          <div className="aol-panel">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold" style={{ fontSize: '11px' }}>Account</h3>
              <span>👤</span>
            </div>
            <p style={{ fontSize: '10px' }} className="mb-1">
              Email: {user.email}
            </p>
            <p style={{ fontSize: '10px' }}>
              Member since: {profile ? new Date(profile.created_at).toLocaleDateString() : '...'}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="aol-window">
          <div className="aol-title-bar">Quick Actions</div>
          <div className="p-4" style={{ background: 'white' }}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                onClick={() => router.push('/api-keys')}
                className="aol-panel text-left cursor-pointer hover:bg-gray-100"
                style={{ padding: '12px' }}
              >
                <div className="text-2xl mb-1">🔑</div>
                <h4 className="font-bold" style={{ fontSize: '11px' }}>API Keys</h4>
                <p style={{ fontSize: '10px' }}>
                  Manage your API keys
                </p>
              </button>

              <button
                onClick={() => router.push('/billing')}
                className="aol-panel text-left cursor-pointer hover:bg-gray-100"
                style={{ padding: '12px' }}
              >
                <div className="text-2xl mb-1">💳</div>
                <h4 className="font-bold" style={{ fontSize: '11px' }}>Add Funds</h4>
                <p style={{ fontSize: '10px' }}>
                  Top up your balance
                </p>
              </button>

              <button
                onClick={() => router.push('/usage')}
                className="aol-panel text-left cursor-pointer hover:bg-gray-100"
                style={{ padding: '12px' }}
              >
                <div className="text-2xl mb-1">📊</div>
                <h4 className="font-bold" style={{ fontSize: '11px' }}>Usage Stats</h4>
                <p style={{ fontSize: '10px' }}>
                  View API usage
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <DashboardPageContent />
    </Suspense>
  )
}
