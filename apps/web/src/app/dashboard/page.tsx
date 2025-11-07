'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface Profile {
  display_name: string | null
  plan: string
  created_at: string
}

interface Credits {
  credits: number
}

interface Subscription {
  status: string | null
  current_period_end: string | null
}

export default function DashboardPage() {
  const { user, loading, signOut } = useAuth()
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [credits, setCredits] = useState<Credits | null>(null)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadUserData()
    }
  }, [user])

  const loadUserData = async () => {
    if (!user) return

    try {
      // Load profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setProfile(profileData)

      // Load credits
      const { data: creditsData } = await supabase
        .from('usage_credits')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setCredits(creditsData)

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
  }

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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      {/* Navigation */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-bold">Dashboard</h1>
            <button
              onClick={signOut}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg transition"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-bold mb-2">
            Welcome back, {profile?.display_name || user.email}!
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Here's an overview of your account
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Plan Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Current Plan</h3>
              <span className="text-2xl">📋</span>
            </div>
            <p className="text-3xl font-bold capitalize">{profile?.plan || 'Free'}</p>
            {subscription?.status && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Status: <span className="capitalize">{subscription.status}</span>
              </p>
            )}
          </div>

          {/* Credits Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Available Credits</h3>
              <span className="text-2xl">💰</span>
            </div>
            <p className="text-3xl font-bold">
              {dataLoading ? '...' : credits?.credits || 0}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Credits remaining
            </p>
          </div>

          {/* Account Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Account</h3>
              <span className="text-2xl">👤</span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
              Email: {user.email}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Member since: {profile ? new Date(profile.created_at).toLocaleDateString() : '...'}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <button
              onClick={() => router.push('/api-keys')}
              className="p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 transition text-left"
            >
              <div className="text-2xl mb-2">🔑</div>
              <h4 className="font-semibold">API Keys</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Manage your API keys
              </p>
            </button>

            <button
              onClick={() => router.push('/billing')}
              className="p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 transition text-left"
            >
              <div className="text-2xl mb-2">💳</div>
              <h4 className="font-semibold">Add Credits</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Top up your account
              </p>
            </button>

            <button
              onClick={() => router.push('/usage')}
              className="p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 transition text-left"
            >
              <div className="text-2xl mb-2">📊</div>
              <h4 className="font-semibold">Usage Stats</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                View API usage
              </p>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
