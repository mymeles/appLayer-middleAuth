'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { createAPIKey, revokeAPIKey, listAPIKeys, type APIKey } from '@/lib/api-keys'

export default function APIKeysPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [apiKeys, setApiKeys] = useState<APIKey[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [keyName, setKeyName] = useState('')
  const [newKey, setNewKey] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [revoking, setRevoking] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadAPIKeys()
    }
  }, [user])

  const loadAPIKeys = async () => {
    setDataLoading(true)
    const keys = await listAPIKeys()
    setApiKeys(keys)
    setDataLoading(false)
  }

  const handleCreateKey = async () => {
    if (!keyName.trim()) return

    setCreating(true)
    const result = await createAPIKey(keyName)
    setCreating(false)

    if (result) {
      setNewKey(result.key)
      setKeyName('')
      await loadAPIKeys()
    } else {
      alert('Failed to create API key')
    }
  }

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) {
      return
    }

    setRevoking(keyId)
    const success = await revokeAPIKey(keyId)
    setRevoking(null)

    if (success) {
      await loadAPIKeys()
    } else {
      alert('Failed to revoke API key')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    alert('Copied to clipboard!')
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
              <h1 className="text-xl font-bold">API Keys</h1>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              + Create New Key
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info Banner */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
          <div className="flex items-start">
            <span className="text-2xl mr-3">🔑</span>
            <div>
              <h3 className="font-semibold mb-1">About API Keys</h3>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                API keys allow you to authenticate requests to our API. Keep your keys secure and never share them publicly.
                Each API call will deduct credits from your account balance.
              </p>
            </div>
          </div>
        </div>

        {/* API Keys List */}
        {dataLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading API keys...</p>
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
            <span className="text-6xl mb-4 block">🔐</span>
            <h3 className="text-xl font-semibold mb-2">No API Keys Yet</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Create your first API key to start making requests
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Create Your First Key
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {apiKeys.map((key) => (
              <div
                key={key.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{key.name}</h3>
                      {key.is_active ? (
                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                          Active
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-xs rounded-full">
                          Revoked
                        </span>
                      )}
                    </div>

                    <div className="font-mono text-sm bg-gray-100 dark:bg-gray-900 px-3 py-2 rounded mb-3 flex items-center justify-between">
                      <span className="text-gray-700 dark:text-gray-300">{key.key_prefix}</span>
                      <button
                        onClick={() => copyToClipboard(key.key_prefix)}
                        className="text-blue-600 hover:text-blue-700 text-xs"
                      >
                        Copy Prefix
                      </button>
                    </div>

                    <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400">
                      <div>
                        Created: {new Date(key.created_at).toLocaleDateString()}
                      </div>
                      <div>
                        Last used: {key.last_used_at ? new Date(key.last_used_at).toLocaleString() : 'Never'}
                      </div>
                    </div>
                  </div>

                  {key.is_active && (
                    <button
                      onClick={() => handleRevokeKey(key.id)}
                      disabled={revoking === key.id}
                      className="ml-4 px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition disabled:opacity-50"
                    >
                      {revoking === key.id ? 'Revoking...' : 'Revoke'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Create New API Key</h2>

            {!newKey ? (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">
                    Key Name
                  </label>
                  <input
                    type="text"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    placeholder="e.g., Production Key"
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500"
                    disabled={creating}
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleCreateKey}
                    disabled={creating || !keyName.trim()}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {creating ? 'Creating...' : 'Create Key'}
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateModal(false)
                      setKeyName('')
                    }}
                    disabled={creating}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-300 mb-2">
                    ⚠️ <strong>Important:</strong> Copy your API key now. You won't be able to see it again!
                  </p>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">
                    Your API Key
                  </label>
                  <div className="font-mono text-sm bg-gray-100 dark:bg-gray-900 px-4 py-3 rounded break-all">
                    {newKey}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => copyToClipboard(newKey)}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    Copy to Clipboard
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateModal(false)
                      setNewKey(null)
                    }}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
