'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'

export default function Home() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [currentPopup, setCurrentPopup] = useState(0)
  const [showPopup, setShowPopup] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Track if component has mounted (client-side only)
  useEffect(() => {
    setMounted(true)
  }, [])

  // Show first popup after 2 seconds, only for non-logged-in users
  useEffect(() => {
    if (mounted && !user && !loading) {
      const timer = setTimeout(() => {
        setShowPopup(true)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [user, loading, mounted])

  const popupAds = [
    {
      title: "🎉 CONGRATULATIONS! YOU'VE WON! 🎉",
      content: (
        <div className="text-center">
          <div className="text-6xl mb-3">💰</div>
          <h3 className="font-bold mb-2" style={{ fontSize: '16px', color: '#FF0000' }}>
            CLAIM YOUR FREE $10 NOW!
          </h3>
          <p className="mb-3" style={{ fontSize: '11px' }}>
            You are our <span className="font-bold">1,000,000th</span> visitor!
          </p>
          <p className="mb-3" style={{ fontSize: '11px' }}>
            Sign up NOW to receive <span className="font-bold">$10 FREE</span> in your account!
          </p>
          <p style={{ fontSize: '9px', fontStyle: 'italic' }}>
            *Offer expires in 5 minutes!
          </p>
          <button
            onClick={() => router.push('/signup')}
            className="aol-button aol-button-primary mt-3"
            style={{ fontSize: '12px', padding: '6px 16px' }}
          >
            CLAIM NOW! 🎁
          </button>
        </div>
      ),
    },
    {
      title: "🚀 Build Your Web3 App in MINUTES! 🚀",
      content: (
        <div className="text-center">
          <div className="text-6xl mb-3">⚡</div>
          <h3 className="font-bold mb-2" style={{ fontSize: '14px' }}>
            Revolutionary AI-Powered Development!
          </h3>
          <p className="mb-2" style={{ fontSize: '11px' }}>
            Build your ENTIRE Web3 application with just a few prompts!
          </p>
          <div className="aol-panel mb-3" style={{ padding: '8px', background: '#FFFF00' }}>
            <p className="font-bold" style={{ fontSize: '10px' }}>
              ✓ Smart Contract Deployment<br/>
              ✓ Frontend Generation<br/>
              ✓ Database Setup<br/>
              ✓ API Integration
            </p>
          </div>
          <p className="font-bold" style={{ fontSize: '12px', color: '#FF0000' }}>
            ALL IN UNDER 5 MINUTES!
          </p>
        </div>
      ),
    },
    {
      title: "💎 LIMITED TIME OFFER! 💎",
      content: (
        <div className="text-center">
          <div className="text-6xl mb-3">🎯</div>
          <h3 className="font-bold mb-2" style={{ fontSize: '14px', color: '#0000FF' }}>
            SPECIAL DEAL FOR NEW USERS!
          </h3>
          <p className="mb-2" style={{ fontSize: '11px' }}>
            Get <span className="font-bold">500% BONUS</span> on your first credit purchase!
          </p>
          <div className="mb-3 p-2" style={{ background: '#FF0000', color: 'white', fontWeight: 'bold', fontSize: '16px' }}>
            BUY $10, GET $60 WORTH!
          </div>
          <p style={{ fontSize: '10px' }}>
            Join thousands of developers already building on AppLayer AI!
          </p>
        </div>
      ),
    },
    {
      title: "⚠️ URGENT SYSTEM MESSAGE ⚠️",
      content: (
        <div className="text-center">
          <div className="text-6xl mb-3">🔔</div>
          <h3 className="font-bold mb-2" style={{ fontSize: '13px' }}>
            Your Free Trial Credits Are Waiting!
          </h3>
          <p className="mb-3" style={{ fontSize: '11px' }}>
            We noticed you haven&apos;t claimed your <span className="font-bold">FREE $10</span> yet!
          </p>
          <div className="aol-panel mb-3" style={{ padding: '8px', background: '#E0E0E0' }}>
            <p style={{ fontSize: '10px' }}>
              &quot;I built my entire NFT marketplace in 10 minutes!&quot; - Sarah K.<br/>
              <span className="font-bold">⭐⭐⭐⭐⭐</span>
            </p>
          </div>
          <p className="font-bold" style={{ fontSize: '11px', color: '#FF0000' }}>
            Don&apos;t miss out! Sign up today!
          </p>
        </div>
      ),
    },
  ]

  const handleClosePopup = () => {
    if (currentPopup < popupAds.length - 1) {
      // Show next popup after a brief delay
      setTimeout(() => {
        setCurrentPopup(currentPopup + 1)
      }, 500)
    } else {
      // All popups shown, hide them
      setShowPopup(false)
      setCurrentPopup(0)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center max-w-2xl">
        {/* AppLayer AI Logo */}
        <div className="aol-logo mb-2">AppLayer AI</div>
        <div className="aol-tagline mb-8">API Authentication Platform</div>

        {/* Welcome Window */}
        <div className="aol-window mb-8">
          <div className="aol-title-bar">
            Welcome to AppLayer AI
          </div>
          <div className="p-8">
            {user ? (
              <div>
                <div className="aol-welcome">
                  <h1>Welcome!</h1>
                  <p>You&apos;re signed in as {user.email}</p>
                </div>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="aol-button aol-button-primary"
                >
                  Go to Dashboard
                </button>
              </div>
            ) : (
              <div>
                <h2 className="text-xl font-bold mb-3">
                  Get Started with AppLayer AI
                </h2>
                <p className="mb-4" style={{ fontSize: '11px' }}>
                  Your gateway to secure authentication and API management
                </p>

                <div className="aol-panel mb-4">
                  <h3 className="font-bold mb-1" style={{ fontSize: '11px' }}>
                    ✓ Free to Start
                  </h3>
                  <p className="mb-2" style={{ fontSize: '11px' }}>Get $10 free when you sign up</p>

                  <h3 className="font-bold mb-1" style={{ fontSize: '11px' }}>
                    ✓ Easy to Use
                  </h3>
                  <p className="mb-2" style={{ fontSize: '11px' }}>Generate API keys in seconds</p>

                  <h3 className="font-bold mb-1" style={{ fontSize: '11px' }}>
                    ✓ Pay As You Go
                  </h3>
                  <p style={{ fontSize: '11px' }}>Only pay for what you use</p>
                </div>

                <div className="space-x-4">
                  <button
                    onClick={() => router.push('/signup')}
                    className="aol-button aol-button-primary"
                  >
                    Sign Up Now
                  </button>
                  <button
                    onClick={() => router.push('/login')}
                    className="aol-button"
                  >
                    Sign In
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ fontSize: '10px', color: '#000' }}>
          <p>© 2025 AppLayer AI. All rights reserved.</p>
          <p className="mt-1">A nostalgic tribute to classic internet design.</p>
        </div>
      </div>

      {/* 90s Style Popup Ads - Only render on client after mount */}
      {mounted && showPopup && !user && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0,0,0,0.3)' }}
        >
          <div
            className="aol-window animate-bounce"
            style={{
              maxWidth: '400px',
              width: '90%',
              animation: 'bounce 0.5s ease-in-out 3'
            }}
          >
            <div className="aol-title-bar flex justify-between items-center">
              <span>{popupAds[currentPopup].title}</span>
              <button
                onClick={handleClosePopup}
                className="aol-button"
                style={{
                  padding: '0px 6px',
                  marginLeft: '8px',
                  fontSize: '11px',
                  fontWeight: 'bold'
                }}
              >
                ✕
              </button>
            </div>
            <div className="p-6" style={{ background: 'white' }}>
              {popupAds[currentPopup].content}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
