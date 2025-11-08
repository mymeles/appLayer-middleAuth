/**
 * Desktop Authentication Example for Dayad Desktop
 * 
 * This is a complete example showing how to integrate authentication
 * with your Electron or Tauri desktop application.
 */

const { app, BrowserWindow, shell, protocol } = require('electron')
const Store = require('electron-store')
const crypto = require('crypto')
const { createClient } = require('@supabase/supabase-js')

// Configuration
const CONFIG = {
  supabaseUrl: 'https://nrtoqnbedpzyfrkixnzo.supabase.co',
  supabaseAnonKey: 'your-anon-key-here',
  authWebUrl: 'http://localhost:3000/auth/desktop', // Change to your production URL
  customProtocol: 'dayad',
}

// Secure storage for tokens
const store = new Store({
  encryptionKey: process.env.ENCRYPTION_KEY || 'your-encryption-key-here',
})

// Global state
let mainWindow = null
let authState = null
let supabase = null

/**
 * Register the custom protocol handler
 */
function registerProtocol() {
  // Set as default protocol client
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(
        CONFIG.customProtocol,
        process.execPath,
        [path.resolve(process.argv[1])]
      )
    }
  } else {
    app.setAsDefaultProtocolClient(CONFIG.customProtocol)
  }
}

/**
 * Handle single instance lock (Windows/Linux)
 */
function handleSingleInstance() {
  const gotTheLock = app.requestSingleInstanceLock()
  
  if (!gotTheLock) {
    app.quit()
    return false
  }
  
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // Someone tried to run a second instance, focus our window
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
    
    // Handle the protocol URL (Windows/Linux)
    const url = commandLine.find(arg => arg.startsWith(`${CONFIG.customProtocol}://`))
    if (url) {
      handleAuthCallback(url)
    }
  })
  
  return true
}

/**
 * Generate a random state token for CSRF protection
 */
function generateState() {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Initiate the authentication flow
 */
function initiateAuth() {
  console.log('Initiating authentication flow...')
  
  // Generate and store state token
  authState = generateState()
  
  // Build the auth URL
  const authUrl = new URL(CONFIG.authWebUrl)
  authUrl.searchParams.append('state', authState)
  
  // Optional: customize the return URL
  // authUrl.searchParams.append('return_url', `${CONFIG.customProtocol}://auth/callback`)
  
  console.log('Opening browser:', authUrl.toString())
  
  // Open the browser
  shell.openExternal(authUrl.toString())
}

/**
 * Handle the authentication callback from the browser
 */
function handleAuthCallback(url) {
  console.log('Received auth callback:', url)
  
  try {
    const parsedUrl = new URL(url)
    
    // Extract parameters
    const params = {
      access_token: parsedUrl.searchParams.get('access_token'),
      refresh_token: parsedUrl.searchParams.get('refresh_token'),
      expires_at: parsedUrl.searchParams.get('expires_at'),
      user_id: parsedUrl.searchParams.get('user_id'),
      email: parsedUrl.searchParams.get('email'),
      state: parsedUrl.searchParams.get('state'),
    }
    
    console.log('Extracted params:', {
      ...params,
      access_token: params.access_token ? '***' : null,
      refresh_token: params.refresh_token ? '***' : null,
    })
    
    // Verify state to prevent CSRF attacks
    if (params.state !== authState) {
      console.error('State mismatch - possible CSRF attack!')
      showError('Authentication failed: Security check failed')
      return
    }
    
    // Clear the state
    authState = null
    
    // Validate tokens
    if (!params.access_token || !params.refresh_token) {
      console.error('Missing tokens in callback')
      showError('Authentication failed: Missing credentials')
      return
    }
    
    // Store tokens securely
    storeTokens(params)
    
    // Initialize Supabase client
    initializeSupabase(params)
    
    // Navigate to main app screen
    navigateToMainScreen()
    
    console.log('Authentication successful!')
    
  } catch (error) {
    console.error('Error handling auth callback:', error)
    showError('Authentication failed: ' + error.message)
  }
}

/**
 * Store authentication tokens securely
 */
function storeTokens(params) {
  console.log('Storing tokens...')
  
  store.set('auth', {
    access_token: params.access_token,
    refresh_token: params.refresh_token,
    expires_at: params.expires_at,
    user_id: params.user_id,
    email: params.email,
    stored_at: new Date().toISOString(),
  })
}

/**
 * Get stored authentication tokens
 */
function getStoredTokens() {
  return store.get('auth')
}

/**
 * Clear stored authentication tokens
 */
function clearTokens() {
  console.log('Clearing tokens...')
  store.delete('auth')
  supabase = null
}

/**
 * Initialize Supabase client with stored tokens
 */
function initializeSupabase(tokens) {
  console.log('Initializing Supabase client...')
  
  supabase = createClient(
    CONFIG.supabaseUrl,
    CONFIG.supabaseAnonKey,
    {
      auth: {
        persistSession: false, // We handle persistence ourselves
      }
    }
  )
  
  // Set the session
  supabase.auth.setSession({
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
  })
  
  // Listen for token refresh
  supabase.auth.onAuthStateChange((event, session) => {
    console.log('Auth state changed:', event)
    
    if (event === 'TOKEN_REFRESHED' && session) {
      console.log('Token refreshed, updating storage...')
      storeTokens({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at,
        user_id: session.user.id,
        email: session.user.email,
      })
    }
    
    if (event === 'SIGNED_OUT') {
      console.log('User signed out')
      clearTokens()
      navigateToLoginScreen()
    }
  })
}

/**
 * Check if user is authenticated
 */
async function isAuthenticated() {
  const tokens = getStoredTokens()
  
  if (!tokens) {
    return false
  }
  
  // Check if token is expired
  const expiresAt = parseInt(tokens.expires_at)
  const now = Math.floor(Date.now() / 1000)
  
  if (expiresAt && expiresAt < now) {
    console.log('Token expired, attempting refresh...')
    
    // Try to refresh the token
    if (supabase) {
      const { data, error } = await supabase.auth.refreshSession()
      if (error) {
        console.error('Failed to refresh token:', error)
        clearTokens()
        return false
      }
      return true
    }
    
    return false
  }
  
  return true
}

/**
 * Sign out the user
 */
async function signOut() {
  console.log('Signing out...')
  
  if (supabase) {
    await supabase.auth.signOut()
  }
  
  clearTokens()
  navigateToLoginScreen()
}

/**
 * Create the main application window
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  })
  
  // Check if user is already authenticated
  const tokens = getStoredTokens()
  
  if (tokens) {
    console.log('Found stored tokens, initializing...')
    initializeSupabase(tokens)
    
    // Verify tokens are still valid
    isAuthenticated().then(authenticated => {
      if (authenticated) {
        navigateToMainScreen()
      } else {
        navigateToLoginScreen()
      }
    })
  } else {
    console.log('No stored tokens, showing login screen')
    navigateToLoginScreen()
  }
}

/**
 * Navigate to the login screen
 */
function navigateToLoginScreen() {
  if (mainWindow) {
    // Load your login HTML or send IPC message to renderer
    mainWindow.loadFile('login.html')
    // Or: mainWindow.webContents.send('navigate', 'login')
  }
}

/**
 * Navigate to the main app screen
 */
function navigateToMainScreen() {
  if (mainWindow) {
    // Load your main app HTML or send IPC message to renderer
    mainWindow.loadFile('main.html')
    // Or: mainWindow.webContents.send('navigate', 'main')
  }
}

/**
 * Show an error message
 */
function showError(message) {
  if (mainWindow) {
    mainWindow.webContents.send('error', message)
  }
  console.error(message)
}

/**
 * Example: Fetch user profile
 */
async function getUserProfile() {
  if (!supabase) {
    throw new Error('Not authenticated')
  }
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .single()
  
  if (error) {
    console.error('Error fetching profile:', error)
    throw error
  }
  
  return data
}

/**
 * Example: Fetch account balance
 */
async function getAccountBalance() {
  if (!supabase) {
    throw new Error('Not authenticated')
  }
  
  const { data, error } = await supabase
    .from('account_balance')
    .select('*')
    .single()
  
  if (error) {
    console.error('Error fetching balance:', error)
    throw error
  }
  
  return data
}

// ============================================================================
// App Lifecycle
// ============================================================================

// Register protocol before app is ready
registerProtocol()

// Handle single instance
if (!handleSingleInstance()) {
  // Another instance is already running, quit
  process.exit(0)
}

// Handle deep links (macOS)
app.on('open-url', (event, url) => {
  event.preventDefault()
  console.log('Received deep link (macOS):', url)
  handleAuthCallback(url)
})

// Create window when app is ready
app.whenReady().then(() => {
  createWindow()
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// ============================================================================
// Export functions for use in renderer process
// ============================================================================

module.exports = {
  initiateAuth,
  signOut,
  isAuthenticated,
  getUserProfile,
  getAccountBalance,
  getStoredTokens,
}

