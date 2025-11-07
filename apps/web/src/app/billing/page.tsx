'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface CreditTransaction {
  id: string
  amount: number
  type: string
  description: string | null
  created_at: string
}

const QUICK_AMOUNTS = [
  { amount: 10, credits: 1000, label: '$10', bonus: 0 },
  { amount: 25, credits: 2500, label: '$25', bonus: 0 },
  { amount: 50, credits: 5000, label: '$50', bonus: 500, popular: true },
  { amount: 100, credits: 10000, label: '$100', bonus: 1500 },
  { amount: 250, credits: 25000, label: '$250', bonus: 5000 },
]

export default function BillingPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [credits, setCredits] = useState<number>(0)
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [customAmount, setCustomAmount] = useState('')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    setDataLoading(true)

    // Load credits
    const { data: creditsData } = await supabase
      .from('usage_credits')
      .select('credits')
      .eq('user_id', user!.id)
      .single()

    if (creditsData) {
      setCredits(creditsData.credits)
    }

    // Load transactions
    const { data: transactionsData } = await supabase
      .from('credit_transactions')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })
      .limit(10)

    if (transactionsData) {
      setTransactions(transactionsData)
    }

    setDataLoading(false)
  }

  const handleTopUp = async (amount: number) => {
    if (processing) return

    setProcessing(true)

    try {
      // Call Edge Function to create Stripe checkout
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session) {
        alert('Please log in again')
        router.push('/login')
        return
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-checkout`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ amount }),
        }
      )

      const data = await response.json()

      if (data.url) {
        // Redirect to Stripe Checkout
        window.location.href = data.url
      } else {
        alert('Failed to create checkout session')
        setProcessing(false)
      }
    } catch (error) {
      console.error('Error creating checkout:', error)
      alert('An error occurred. Please try again.')
      setProcessing(false)
    }
  }

  const handleCustomTopUp = () => {
    const amount = parseInt(customAmount)
    if (isNaN(amount) || amount < 10 || amount > 10000) {
      alert('Please enter an amount between $10 and $10,000')
      return
    }
    handleTopUp(amount)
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
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
              >
                ← Back
              </button>
              <h1 className="text-xl font-bold">Credits & Billing</h1>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Current Balance */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg shadow-lg p-8 text-white mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-2">Current Balance</p>
              <h2 className="text-5xl font-bold">
                {dataLoading ? '...' : credits.toLocaleString()}
              </h2>
              <p className="text-blue-100 mt-2">API credits</p>
            </div>
            <div className="text-6xl">💳</div>
          </div>
        </div>

        {/* Quick Top-Up */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h3 className="text-xl font-semibold mb-4">Quick Top-Up</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            $1 = 100 credits • Instant delivery
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
            {QUICK_AMOUNTS.map((option) => (
              <button
                key={option.amount}
                onClick={() => handleTopUp(option.amount)}
                disabled={processing}
                className={`relative p-6 border-2 rounded-lg hover:border-blue-500 hover:shadow-lg transition disabled:opacity-50 ${
                  option.popular
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700'
                }`}
              >
                {option.popular && (
                  <span className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white text-xs px-3 py-1 rounded-full">
                    Popular
                  </span>
                )}
                <div className="text-center">
                  <div className="text-2xl font-bold mb-2">{option.label}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    {option.credits.toLocaleString()} credits
                  </div>
                  {option.bonus > 0 && (
                    <div className="text-xs text-green-600 dark:text-green-400 font-medium">
                      +{option.bonus.toLocaleString()} bonus
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          {/* Custom Amount */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
            <h4 className="font-semibold mb-3">Custom Amount</h4>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500">
                  $
                </span>
                <input
                  type="number"
                  min="10"
                  max="10000"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Enter amount (10-10,000)"
                  className="w-full pl-8 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500"
                  disabled={processing}
                />
              </div>
              <button
                onClick={handleCustomTopUp}
                disabled={processing || !customAmount}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Add Credits'}
              </button>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              You'll receive {customAmount ? (parseInt(customAmount) * 100).toLocaleString() : '0'}{' '}
              credits
            </p>
          </div>
        </div>

        {/* Transaction History */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4">Transaction History</h3>

          {dataLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No transactions yet
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4">Date</th>
                    <th className="text-left py-3 px-4">Description</th>
                    <th className="text-left py-3 px-4">Type</th>
                    <th className="text-right py-3 px-4">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                      <td className="py-3 px-4 text-sm">
                        {new Date(tx.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-sm">{tx.description}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-1 text-xs rounded-full ${
                            tx.type === 'top_up'
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                              : tx.type === 'usage'
                              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-sm text-right font-medium ${
                          tx.amount > 0
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {tx.amount > 0 ? '+' : ''}
                        {tx.amount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
