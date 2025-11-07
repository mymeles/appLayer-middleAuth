'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface UsageLog {
  id: string
  endpoint: string
  method: string
  status_code: number
  credits_used: number
  created_at: string
}

interface UsageStats {
  date: string
  total_calls: number
  total_credits_used: number
}

export default function UsagePage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [usageLogs, setUsageLogs] = useState<UsageLog[]>([])
  const [stats, setStats] = useState<UsageStats[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [period, setPeriod] = useState(7) // 7, 30, or 90 days

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadUsageData()
    }
  }, [user, period])

  const loadUsageData = async () => {
    setDataLoading(true)

    // Load recent usage logs
    const { data: logsData } = await supabase
      .from('usage_logs')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })
      .limit(50)

    if (logsData) {
      setUsageLogs(logsData)
    }

    // Load usage stats via RPC
    const { data: statsData } = await supabase.rpc('get_usage_stats', {
      days: period,
    })

    if (statsData) {
      setStats(statsData)
    }

    setDataLoading(false)
  }

  const totalCalls = stats.reduce((sum, day) => sum + (day.total_calls || 0), 0)
  const totalCredits = stats.reduce((sum, day) => sum + (day.total_credits_used || 0), 0)
  const avgCreditsPerCall = totalCalls > 0 ? Math.round(totalCredits / totalCalls) : 0

  const exportToCSV = () => {
    if (usageLogs.length === 0) {
      alert('No data to export')
      return
    }

    const headers = ['Date', 'Endpoint', 'Method', 'Status', 'Credits Used']
    const rows = usageLogs.map((log) => [
      new Date(log.created_at).toLocaleString(),
      log.endpoint,
      log.method,
      log.status_code,
      log.credits_used,
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `usage-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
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
              <h1 className="text-xl font-bold">API Usage</h1>
            </div>
            <div className="flex items-center gap-4">
              {/* Period Selector */}
              <select
                value={period}
                onChange={(e) => setPeriod(parseInt(e.target.value))}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              >
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>

              <button
                onClick={exportToCSV}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Total Calls */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Total Calls</h3>
              <span className="text-2xl">📊</span>
            </div>
            <p className="text-3xl font-bold">
              {dataLoading ? '...' : totalCalls.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Last {period} days
            </p>
          </div>

          {/* Credits Used */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Credits Used</h3>
              <span className="text-2xl">💰</span>
            </div>
            <p className="text-3xl font-bold">
              {dataLoading ? '...' : totalCredits.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Last {period} days
            </p>
          </div>

          {/* Avg Per Call */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Avg per Call</h3>
              <span className="text-2xl">📈</span>
            </div>
            <p className="text-3xl font-bold">
              {dataLoading ? '...' : avgCreditsPerCall}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Credits per API call
            </p>
          </div>
        </div>

        {/* Usage Chart (Simple Bar Chart) */}
        {stats.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Daily Usage</h3>
            <div className="space-y-2">
              {stats.slice(0, 14).map((day) => {
                const maxCalls = Math.max(...stats.map((d) => d.total_calls || 0))
                const width = maxCalls > 0 ? ((day.total_calls || 0) / maxCalls) * 100 : 0

                return (
                  <div key={day.date} className="flex items-center gap-4">
                    <div className="w-24 text-sm text-gray-600 dark:text-gray-400">
                      {new Date(day.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-8 relative">
                      <div
                        className="bg-blue-600 h-8 rounded-full flex items-center justify-end pr-3 text-white text-sm font-medium"
                        style={{ width: `${Math.max(width, 5)}%` }}
                      >
                        {day.total_calls > 0 && day.total_calls}
                      </div>
                    </div>
                    <div className="w-24 text-sm text-right text-gray-600 dark:text-gray-400">
                      {day.total_credits_used?.toLocaleString()} credits
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Recent API Calls */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Recent API Calls</h3>

          {dataLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : usageLogs.length === 0 ? (
            <div className="text-center py-12">
              <span className="text-6xl mb-4 block">📊</span>
              <h4 className="text-xl font-semibold mb-2">No Usage Yet</h4>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Start making API calls to see your usage here
              </p>
              <button
                onClick={() => router.push('/api-keys')}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                View API Keys
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4">Date & Time</th>
                    <th className="text-left py-3 px-4">Endpoint</th>
                    <th className="text-left py-3 px-4">Method</th>
                    <th className="text-center py-3 px-4">Status</th>
                    <th className="text-right py-3 px-4">Credits</th>
                  </tr>
                </thead>
                <tbody>
                  {usageLogs.map((log) => (
                    <tr
                      key={log.id}
                      className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                      <td className="py-3 px-4 text-sm">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm font-mono">{log.endpoint}</td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-1 text-xs rounded bg-gray-100 dark:bg-gray-700">
                          {log.method}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-1 text-xs rounded ${
                            log.status_code >= 200 && log.status_code < 300
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                              : log.status_code >= 400
                              ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                              : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                          }`}
                        >
                          {log.status_code}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-right font-medium">
                        {log.credits_used}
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
