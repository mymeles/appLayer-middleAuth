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
              <span style={{ fontSize: '12px', fontWeight: 'bold' }}>API Keys</span>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="aol-button aol-button-primary"
            >
              + Create New Key
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Info Banner */}
        <div className="aol-panel mb-4" style={{ padding: '8px' }}>
          <div className="flex items-start gap-2">
            <span>🔑</span>
            <div>
              <h3 className="font-bold mb-1" style={{ fontSize: '11px' }}>About API Keys</h3>
              <p style={{ fontSize: '10px' }}>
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
            <p className="mt-4" style={{ fontSize: '11px' }}>Loading API keys...</p>
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="aol-window">
            <div className="aol-title-bar">API Keys</div>
            <div className="p-12 text-center" style={{ background: 'white' }}>
              <span className="text-6xl mb-4 block">🔐</span>
              <h3 className="font-bold mb-2" style={{ fontSize: '14px' }}>No API Keys Yet</h3>
              <p className="mb-4" style={{ fontSize: '11px' }}>
                Create your first API key to start making requests
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="aol-button aol-button-primary"
              >
                Create Your First Key
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {apiKeys.map((key) => (
              <div key={key.id} className="aol-window">
                <div className="aol-title-bar">{key.name}</div>
                <div className="p-4" style={{ background: 'white' }}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {key.is_active ? (
                          <span className="aol-badge aol-badge-online">Active</span>
                        ) : (
                          <span className="aol-badge aol-badge-offline">Revoked</span>
                        )}
                      </div>

                      <div className="aol-panel mb-2" style={{ padding: '4px 8px', fontFamily: 'monospace', fontSize: '10px' }}>
                        <div className="flex items-center justify-between">
                          <span>{key.key_prefix}</span>
                          <button
                            onClick={() => copyToClipboard(key.key_prefix)}
                            className="aol-link" style={{ fontSize: '9px' }}
                          >
                            Copy
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-4" style={{ fontSize: '10px' }}>
                        <div>Created: {new Date(key.created_at).toLocaleDateString()}</div>
                        <div>Last used: {key.last_used_at ? new Date(key.last_used_at).toLocaleString() : 'Never'}</div>
                      </div>
                    </div>

                    {key.is_active && (
                      <button
                        onClick={() => handleRevokeKey(key.id)}
                        disabled={revoking === key.id}
                        className="aol-button ml-4"
                        style={{ background: '#800000', color: 'white', border: '2px outset #A00000' }}
                      >
                        {revoking === key.id ? 'Revoking...' : 'Revoke'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 flex items-center justify-center p-4 z-50" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="aol-window" style={{ maxWidth: '400px', width: '100%' }}>
            <div className="aol-title-bar">Create New API Key</div>
            <div className="p-4" style={{ background: 'white' }}>
              {!newKey ? (
                <>
                  <div className="mb-3">
                    <label className="block font-bold mb-1" style={{ fontSize: '11px' }}>
                      Key Name
                    </label>
                    <input
                      type="text"
                      value={keyName}
                      onChange={(e) => setKeyName(e.target.value)}
                      placeholder="e.g., Production Key"
                      className="aol-input w-full"
                      disabled={creating}
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleCreateKey}
                      disabled={creating || !keyName.trim()}
                      className="aol-button aol-button-primary flex-1"
                    >
                      {creating ? 'Creating...' : 'Create Key'}
                    </button>
                    <button
                      onClick={() => {
                        setShowCreateModal(false)
                        setKeyName('')
                      }}
                      disabled={creating}
                      className="aol-button"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-3 aol-panel" style={{ padding: '8px', background: '#FFFF00' }}>
                    <p style={{ fontSize: '10px' }} className="font-bold">
                      ⚠️ Important: Copy your API key now. You won&apos;t be able to see it again!
                    </p>
                  </div>

                  <div className="mb-3">
                    <label className="block font-bold mb-1" style={{ fontSize: '11px' }}>
                      Your API Key
                    </label>
                    <div className="aol-panel" style={{ padding: '8px', fontFamily: 'monospace', fontSize: '10px', wordBreak: 'break-all' }}>
                      {newKey}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => copyToClipboard(newKey)}
                      className="aol-button aol-button-primary flex-1"
                    >
                      Copy to Clipboard
                    </button>
                    <button
                      onClick={() => {
                        setShowCreateModal(false)
                        setNewKey(null)
                      }}
                      className="aol-button"
                    >
                      Done
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
