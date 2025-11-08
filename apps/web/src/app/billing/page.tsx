'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface CreditTransaction {
  id: string
  amount_usd?: string | number
  amount?: number
  type: string
  description: string | null
  created_at: string
}

const QUICK_AMOUNTS = [
  { amount: 10, label: '$10' },
  { amount: 25, label: '$25' },
  { amount: 50, label: '$50', popular: true },
  { amount: 100, label: '$100' },
  { amount: 250, label: '$250' },
]

export default function BillingPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [balance, setBalance] = useState<number>(0)
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [customAmount, setCustomAmount] = useState('')
  const [processing, setProcessing] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadData()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const loadData = async () => {
    setDataLoading(true)

    // Load balance
    const { data: balanceData } = await supabase
      .from('account_balance')
      .select('balance_usd')
      .eq('user_id', user!.id)
      .single()

    if (balanceData) {
      setBalance(balanceData.balance_usd)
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
          <p className="mt-4">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="aol-nav">
        <div className="max-w-7xl mx-auto px-2">
          <div className="flex justify-between items-center" style={{ height: '32px' }}>
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push('/dashboard')}
                className="aol-button"
                style={{ padding: '2px 8px' }}
              >
                ← Back
              </button>
              <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Credits & Billing</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Current Balance */}
        <div className="aol-window mb-4">
          <div className="aol-title-bar">Current Balance</div>
          <div className="p-6" style={{ background: 'var(--aol-teal)', color: 'white' }}>
            <div className="flex items-center justify-between">
              <div>
                <p style={{ fontSize: '10px', marginBottom: '4px' }}>Available Balance</p>
                <h2 className="text-5xl font-bold">
                  {dataLoading ? '...' : `$${balance.toFixed(2)}`}
                </h2>
                <p style={{ fontSize: '10px', marginTop: '4px' }}>USD</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="text-6xl">💳</div>
                <button
                  onClick={() => loadData()}
                  disabled={refreshing || dataLoading}
                  className="aol-button aol-button-small"
                  style={{ fontSize: '9px', padding: '2px 6px' }}
                >
                  {refreshing ? '⟳' : '↻'} Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Top-Up */}
        <div className="aol-window mb-4">
          <div className="aol-title-bar">Quick Top-Up</div>
          <div className="p-4" style={{ background: 'white' }}>
            <p className="mb-3" style={{ fontSize: '11px' }}>
              Add funds to your account • Instant delivery
            </p>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4">
              {QUICK_AMOUNTS.map((option) => (
                <button
                  key={option.amount}
                  onClick={() => handleTopUp(option.amount)}
                  disabled={processing}
                  className="aol-panel relative cursor-pointer hover:bg-gray-100"
                  style={{
                    padding: '12px',
                    background: option.popular ? '#E0E0E0' : 'white'
                  }}
                >
                  {option.popular && (
                    <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-black text-white px-2 py-1" style={{ fontSize: '9px', fontWeight: 'bold' }}>
                      POPULAR
                    </div>
                  )}
                  <div className="text-center">
                    <div className="font-bold" style={{ fontSize: '18px' }}>{option.label}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* Custom Amount */}
            <div className="aol-separator"></div>
            <div className="pt-3">
              <h4 className="font-bold mb-2" style={{ fontSize: '11px' }}>Custom Amount</h4>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <span className="absolute left-2 top-1/2 transform -translate-y-1/2" style={{ fontSize: '11px' }}>
                    $
                  </span>
                  <input
                    type="number"
                    min="10"
                    max="10000"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="Enter amount (10-10,000)"
                    className="aol-input w-full pl-4"
                    disabled={processing}
                  />
                </div>
                <button
                  onClick={handleCustomTopUp}
                  disabled={processing || !customAmount}
                  className="aol-button aol-button-primary"
                >
                  {processing ? 'Processing...' : 'Add Funds'}
                </button>
              </div>
              <p style={{ fontSize: '10px' }} className="mt-1">
                {customAmount && `Add $${parseInt(customAmount).toFixed(2)} to your balance`}
              </p>
            </div>
          </div>
        </div>

        {/* Transaction History */}
        <div className="aol-window">
          <div className="aol-title-bar">Transaction History</div>
          <div className="p-4" style={{ background: 'white' }}>
            {dataLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8" style={{ fontSize: '11px' }}>
                No transactions yet
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left py-2 px-2">Date</th>
                      <th className="text-left py-2 px-2">Description</th>
                      <th className="text-left py-2 px-2">Type</th>
                      <th className="text-right py-2 px-2">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => {
                      const amt = Number((tx as any).amount_usd ?? (tx as any).amount ?? 0);
                      return (
                        <tr key={tx.id}>
                          <td className="py-2 px-2">
                            {new Date(tx.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-2 px-2">{tx.description}</td>
                          <td className="py-2 px-2">
                            <span className={tx.type === 'top_up' ? 'aol-badge aol-badge-online' : 'aol-badge'}>
                              {tx.type}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right font-bold" style={{ color: amt > 0 ? '#008000' : '#800000' }}>
                            {amt > 0 ? '+' : ''}
                            {amt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
