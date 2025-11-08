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
  cost_usd: number
  created_at: string
}

interface UsageStats {
  date: string
  total_calls: number
  total_cost_usd: number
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
  const totalCost = stats.reduce((sum, day) => sum + (day.total_cost_usd || 0), 0)
  const avgCostPerCall = totalCalls > 0 ? (totalCost / totalCalls) : 0

  const exportToCSV = () => {
    if (usageLogs.length === 0) {
      alert('No data to export')
      return
    }

    const headers = ['Date', 'Endpoint', 'Method', 'Status', 'Cost USD']
    const rows = usageLogs.map((log) => [
      new Date(log.created_at).toLocaleString(),
      log.endpoint,
      log.method,
      log.status_code,
      log.cost_usd.toFixed(2),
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
              <span style={{ fontSize: '12px', fontWeight: 'bold' }}>API Usage</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={period}
                onChange={(e) => setPeriod(parseInt(e.target.value))}
                className="aol-input"
                style={{ padding: '2px 4px' }}
              >
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>

              <button
                onClick={exportToCSV}
                className="aol-button"
              >
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          {/* Total Calls */}
          <div className="aol-panel">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold" style={{ fontSize: '11px' }}>Total Calls</h3>
              <span>📊</span>
            </div>
            <p className="text-xl font-bold">
              {dataLoading ? '...' : totalCalls.toLocaleString()}
            </p>
            <p style={{ fontSize: '10px' }} className="mt-1">
              Last {period} days
            </p>
          </div>

          {/* Cost */}
          <div className="aol-panel">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold" style={{ fontSize: '11px' }}>Total Cost</h3>
              <span>💰</span>
            </div>
            <p className="text-xl font-bold">
              {dataLoading ? '...' : `$${totalCost.toFixed(2)}`}
            </p>
            <p style={{ fontSize: '10px' }} className="mt-1">
              Last {period} days
            </p>
          </div>

          {/* Avg Per Call */}
          <div className="aol-panel">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold" style={{ fontSize: '11px' }}>Avg per Call</h3>
              <span>📈</span>
            </div>
            <p className="text-xl font-bold">
              {dataLoading ? '...' : `$${avgCostPerCall.toFixed(4)}`}
            </p>
            <p style={{ fontSize: '10px' }} className="mt-1">
              USD per API call
            </p>
          </div>
        </div>

        {/* Usage Chart */}
        {stats.length > 0 && (
          <div className="aol-window mb-4">
            <div className="aol-title-bar">Daily Usage</div>
            <div className="p-4" style={{ background: 'white' }}>
              <div className="space-y-2">
                {stats.slice(0, 14).map((day) => {
                  const maxCalls = Math.max(...stats.map((d) => d.total_calls || 0))
                  const width = maxCalls > 0 ? ((day.total_calls || 0) / maxCalls) * 100 : 0

                  return (
                    <div key={day.date} className="flex items-center gap-2">
                      <div style={{ width: '80px', fontSize: '10px' }}>
                        {new Date(day.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                      <div className="flex-1 relative" style={{ height: '20px', background: '#E0E0E0', border: '1px inset var(--aol-chrome-dark)' }}>
                        <div
                          style={{
                            width: `${Math.max(width, 5)}%`,
                            height: '100%',
                            background: 'var(--aol-blue-title)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            paddingRight: '4px',
                            color: 'white',
                            fontSize: '10px',
                            fontWeight: 'bold'
                          }}
                        >
                          {day.total_calls > 0 && day.total_calls}
                        </div>
                      </div>
                      <div style={{ width: '80px', fontSize: '10px', textAlign: 'right' }}>
                        ${day.total_cost_usd?.toFixed(2)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Recent API Calls */}
        <div className="aol-window">
          <div className="aol-title-bar">Recent API Calls</div>
          <div className="p-4" style={{ background: 'white' }}>
            {dataLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : usageLogs.length === 0 ? (
              <div className="text-center py-12">
                <span className="text-6xl mb-4 block">📊</span>
                <h4 className="font-bold mb-2" style={{ fontSize: '14px' }}>No Usage Yet</h4>
                <p className="mb-4" style={{ fontSize: '11px' }}>
                  Start making API calls to see your usage here
                </p>
                <button
                  onClick={() => router.push('/api-keys')}
                  className="aol-button aol-button-primary"
                >
                  View API Keys
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left py-2 px-2">Date & Time</th>
                      <th className="text-left py-2 px-2">Endpoint</th>
                      <th className="text-left py-2 px-2">Method</th>
                      <th className="text-center py-2 px-2">Status</th>
                      <th className="text-right py-2 px-2">Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usageLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 px-2">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="py-2 px-2" style={{ fontFamily: 'monospace', fontSize: '10px' }}>{log.endpoint}</td>
                        <td className="py-2 px-2">
                          <span className="aol-badge">{log.method}</span>
                        </td>
                        <td className="py-2 px-2 text-center">
                          <span className={
                            log.status_code >= 200 && log.status_code < 300
                              ? 'aol-badge aol-badge-online'
                              : 'aol-badge aol-badge-offline'
                          }>
                            {log.status_code}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-bold">
                          ${log.cost_usd.toFixed(4)}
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
    </div>
  )
}
