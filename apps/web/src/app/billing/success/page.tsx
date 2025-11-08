'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function SuccessContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [amount, setAmount] = useState<string | null>(null)

  useEffect(() => {
    const amountParam = searchParams.get('amount')
    if (amountParam) {
      setAmount(amountParam)
    }
    // Auto-redirect to dashboard after 3 seconds
    const timer = setTimeout(() => {
      router.push('/dashboard')
    }, 3000)
    return () => clearTimeout(timer)
  }, [searchParams, router])

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="aol-window" style={{ width: '400px', maxWidth: '90%' }}>
        <div className="aol-title-bar">Payment Successful</div>
        <div className="p-6 text-center" style={{ background: 'white' }}>
          <div className="text-6xl mb-4">✅</div>

          <h2 className="font-bold mb-2" style={{ fontSize: '16px' }}>
            Payment Successful!
          </h2>

          {amount && (
            <p className="mb-4" style={{ fontSize: '12px' }}>
              <span className="font-bold" style={{ fontSize: '24px', color: '#008000' }}>
                ${amount}
              </span>
              <br />
              has been added to your account
            </p>
          )}

          <p style={{ fontSize: '11px' }} className="mb-6">
            Your balance is now available and ready to use with your API keys.
          </p>

          <div className="space-y-2">
            <button
              onClick={() => router.push('/dashboard')}
              className="aol-button aol-button-primary w-full"
            >
              Go to Dashboard
            </button>

            <button
              onClick={() => router.push('/api-keys')}
              className="aol-button w-full"
            >
              View API Keys
            </button>
          </div>

          <p style={{ fontSize: '10px' }} className="mt-4 text-gray-500">
            Redirecting to dashboard in 3 seconds...
          </p>
        </div>
      </div>
    </div>
  )
}

export default function BillingSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <SuccessContent />
    </Suspense>
  )
}
