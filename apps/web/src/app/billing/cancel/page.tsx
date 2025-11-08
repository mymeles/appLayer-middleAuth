'use client'

import { useRouter } from 'next/navigation'

export default function BillingCancelPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="aol-window" style={{ width: '400px', maxWidth: '90%' }}>
        <div className="aol-title-bar">Payment Cancelled</div>
        <div className="p-6 text-center" style={{ background: 'white' }}>
          <div className="text-6xl mb-4">❌</div>

          <h2 className="font-bold mb-2" style={{ fontSize: '16px' }}>
            Payment Cancelled
          </h2>

          <p style={{ fontSize: '11px' }} className="mb-6">
            Your payment was cancelled. No charges were made to your account.
          </p>

          <div className="space-y-2">
            <button
              onClick={() => router.push('/billing')}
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
