'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { revokeAPIKey, listAPIKeys, type APIKey } from '@/lib/api-keys'
import { LITELLM_VIRTUAL_KEY_NAME } from '@/lib/api-key-constants'

export default function APIKeysPage() {
  const { user, loading, session } = useAuth()
  const router = useRouter()
  const [apiKeys, setApiKeys] = useState<APIKey[]>([])
  const [dataLoading, setDataLoading] = useState(true)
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

  // Manual key creation disabled - keys are auto-provisioned on login

  const handleRevokeKey = async (key: APIKey) => {
    if (!session?.access_token && key.name === LITELLM_VIRTUAL_KEY_NAME) {
      alert('Missing session. Please sign in again.')
      return
    }

    if (!confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) {
      return
    }

    setRevoking(key.id)
    const success = await revokeAPIKey(key, session?.access_token)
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

  const liteLLMKey = apiKeys.find(
    (key) => key.name === LITELLM_VIRTUAL_KEY_NAME && key.is_active
  )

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
            <div className="aol-badge aol-badge-online" style={{ fontSize: '10px' }}>
              {liteLLMKey ? '✓ Key Active' : 'Auto-provisioned on login'}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Info Banner */}
        <div className="aol-panel mb-4" style={{ padding: '8px', background: '#E0F0FF' }}>
          <div className="flex items-start gap-2">
            <span>🔑</span>
            <div>
              <h3 className="font-bold mb-1" style={{ fontSize: '11px' }}>About API Keys</h3>
              <p style={{ fontSize: '10px' }}>
                Your LiteLLM API key was <strong>automatically created</strong> when you signed in.
                This key lets Dayad Desktop call the AI gateway on your behalf.
                Copy the key and store it securely in your desktop app.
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
              <h3 className="font-bold mb-2" style={{ fontSize: '14px' }}>Your API Key is Being Provisioned</h3>
              <p className="mb-4" style={{ fontSize: '11px' }}>
                Your LiteLLM API key was automatically created when you signed in.
                Refresh this page if you don&apos;t see it yet.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="aol-button aol-button-primary"
              >
                Refresh Page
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
                        {key.name === LITELLM_VIRTUAL_KEY_NAME ? (
                          <span className="aol-badge aol-badge-online">LiteLLM</span>
                        ) : key.is_active ? (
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
                            onClick={() => handleRevokeKey(key)}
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

      {/* Info: Manual key creation disabled */}
      {/* Keys are now auto-provisioned on login */}
    </div>
  )
}
