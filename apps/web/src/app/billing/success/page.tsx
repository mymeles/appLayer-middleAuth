'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

export default function BillingSuccessPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [credits, setCredits] = useState<string | null>(null)

  useEffect(() => {
    const creditsParam = searchParams.get('credits')
    if (creditsParam) {
      setCredits(parseInt(creditsParam).toLocaleString())
    }
  }, [searchParams])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 text-center">
        <div className="text-6xl mb-6">✅</div>

        <h1 className="text-3xl font-bold mb-4">Payment Successful!</h1>

        {credits && (
          <p className="text-lg text-gray-600 dark:text-gray-400 mb-6">
            <strong className="text-2xl text-green-600 dark:text-green-400 block mb-2">
              +{credits} credits
            </strong>
            have been added to your account
          </p>
        )}

        <p className="text-gray-600 dark:text-gray-400 mb-8">
          Your credits are now available and ready to use with your API keys.
        </p>

        <div className="space-y-3">
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Go to Dashboard
          </button>

          <button
            onClick={() => router.push('/api-keys')}
            className="w-full px-6 py-3 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
          >
            View API Keys
          </button>
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400 mt-6">
          Need help? Contact support@yourdomain.com
        </p>
      </div>
    </div>
  )
}
