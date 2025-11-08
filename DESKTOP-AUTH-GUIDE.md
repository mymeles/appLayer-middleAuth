# Desktop Application Authentication Guide

This guide explains how to integrate authentication with your Dayad Desktop application.

## Overview

The authentication flow works like this:

1. **Desktop app** generates a unique state token and opens the user's browser
2. **User** signs up or logs in via the web interface
3. **Web app** redirects back to the desktop app via a custom URL scheme
4. **Desktop app** receives the access token and authenticates the user

## Flow Diagram

```
┌─────────────┐                    ┌──────────────┐                    ┌─────────────┐
│   Desktop   │                    │   Browser    │                    │  Supabase   │
│     App     │                    │  (Web Auth)  │                    │   Backend   │
└──────┬──────┘                    └──────┬───────┘                    └──────┬──────┘
       │                                  │                                   │
       │ 1. Generate state token          │                                   │
       │ 2. Open browser                  │                                   │
       ├─────────────────────────────────>│                                   │
       │  dayad://auth?state=xyz          │                                   │
       │                                  │                                   │
       │                                  │ 3. User signs up/in               │
       │                                  ├──────────────────────────────────>│
       │                                  │                                   │
       │                                  │ 4. Session created                │
       │                                  │<──────────────────────────────────┤
       │                                  │                                   │
       │ 5. Redirect with tokens          │                                   │
       │<─────────────────────────────────┤                                   │
       │  dayad://auth/callback?          │                                   │
       │    access_token=...&             │                                   │
       │    refresh_token=...&            │                                   │
       │    state=xyz                     │                                   │
       │                                  │                                   │
       │ 6. Verify state & store tokens   │                                   │
       │                                  │                                   │
       │ 7. Make authenticated API calls  │                                   │
       ├──────────────────────────────────┼──────────────────────────────────>│
       │  Authorization: Bearer <token>   │                                   │
       │                                  │                                   │
```

## Step 1: Register Custom URL Scheme

Your desktop app needs to register a custom URL scheme to receive the authentication callback.

### For Electron Apps

In your `main.js` or `main.ts`:

```javascript
const { app, protocol } = require('electron')

// Register the custom protocol
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('dayad', process.execPath, [path.resolve(process.argv[1])])
  }
} else {
  app.setAsDefaultProtocolClient('dayad')
}

// Handle the protocol URL
app.on('open-url', (event, url) => {
  event.preventDefault()
  handleAuthCallback(url)
})

// For Windows/Linux
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // Someone tried to run a second instance, focus our window instead
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
    
    // Handle the protocol URL (Windows/Linux)
    const url = commandLine.find(arg => arg.startsWith('dayad://'))
    if (url) {
      handleAuthCallback(url)
    }
  })
}
```

### For Tauri Apps

In your `tauri.conf.json`:

```json
{
  "tauri": {
    "bundle": {
      "identifier": "com.dayad.app",
      "deeplink": {
        "schemes": ["dayad"]
      }
    }
  }
}
```

In your Rust code:

```rust
use tauri::Manager;

#[tauri::command]
fn handle_deep_link(url: String) {
    // Parse and handle the auth callback
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_deep_link::init())
        .setup(|app| {
            let handle = app.handle();
            tauri_plugin_deep_link::register("dayad", move |request| {
                handle.emit_all("deep-link", request).unwrap();
            })?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

## Step 2: Initiate Authentication Flow

When the user clicks "Sign In" in your desktop app:

```javascript
const crypto = require('crypto')
const { shell } = require('electron')

// Generate a random state token for CSRF protection
function generateState() {
  return crypto.randomBytes(32).toString('hex')
}

// Store the state temporarily
let authState = null

function initiateAuth() {
  // Generate and store state
  authState = generateState()
  
  // Build the auth URL
  const authUrl = new URL('https://yourdomain.com/auth/desktop')
  authUrl.searchParams.append('state', authState)
  
  // Optional: customize the return URL
  // authUrl.searchParams.append('return_url', 'dayad://auth/callback')
  
  // Open the browser
  shell.openExternal(authUrl.toString())
}
```

## Step 3: Handle the Callback

When the web app redirects back to your desktop app:

```javascript
function handleAuthCallback(url) {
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
    
    // Verify state to prevent CSRF attacks
    if (params.state !== authState) {
      console.error('State mismatch - possible CSRF attack')
      return
    }
    
    // Clear the state
    authState = null
    
    // Validate tokens
    if (!params.access_token || !params.refresh_token) {
      console.error('Missing tokens in callback')
      return
    }
    
    // Store tokens securely
    storeTokens(params)
    
    // Initialize Supabase client with the tokens
    initializeSupabase(params)
    
    // Navigate to main app screen
    navigateToMainScreen()
    
  } catch (error) {
    console.error('Error handling auth callback:', error)
  }
}
```

## Step 4: Store Tokens Securely

Use your platform's secure storage:

### Electron (using electron-store with encryption)

```javascript
const Store = require('electron-store')

const store = new Store({
  encryptionKey: 'your-encryption-key', // Use a proper key management solution
})

function storeTokens(params) {
  store.set('auth', {
    access_token: params.access_token,
    refresh_token: params.refresh_token,
    expires_at: params.expires_at,
    user_id: params.user_id,
    email: params.email,
  })
}

function getStoredTokens() {
  return store.get('auth')
}

function clearTokens() {
  store.delete('auth')
}
```

### Tauri (using tauri-plugin-store)

```rust
use tauri_plugin_store::StoreBuilder;

#[tauri::command]
fn store_tokens(access_token: String, refresh_token: String) -> Result<(), String> {
    let store = StoreBuilder::new("auth.dat").build();
    store.insert("access_token".to_string(), json!(access_token))?;
    store.insert("refresh_token".to_string(), json!(refresh_token))?;
    store.save()?;
    Ok(())
}
```

## Step 5: Initialize Supabase Client

```javascript
const { createClient } = require('@supabase/supabase-js')

let supabase = null

function initializeSupabase(tokens) {
  supabase = createClient(
    'https://your-project.supabase.co',
    'your-anon-key',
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
    if (event === 'TOKEN_REFRESHED' && session) {
      storeTokens({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at,
        user_id: session.user.id,
        email: session.user.email,
      })
    }
  })
}
```

## Step 6: Make Authenticated API Calls

```javascript
// Get user profile
async function getUserProfile() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .single()
  
  if (error) {
    console.error('Error fetching profile:', error)
    return null
  }
  
  return data
}

// Get account balance
async function getAccountBalance() {
  const { data, error } = await supabase
    .from('account_balance')
    .select('*')
    .single()
  
  if (error) {
    console.error('Error fetching balance:', error)
    return null
  }
  
  return data
}

// Make API call with API key
async function callYourAPI(apiKey, endpoint, payload) {
  const response = await fetch(`https://your-api.com/${endpoint}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  
  return response.json()
}
```

## Complete Example (Electron)

```javascript
// main.js
const { app, BrowserWindow, shell, protocol } = require('electron')
const Store = require('electron-store')
const crypto = require('crypto')
const { createClient } = require('@supabase/supabase-js')

const store = new Store({ encryptionKey: process.env.ENCRYPTION_KEY })
let mainWindow = null
let authState = null
let supabase = null

// Register protocol
app.setAsDefaultProtocolClient('dayad')

// Handle deep links
app.on('open-url', (event, url) => {
  event.preventDefault()
  handleAuthCallback(url)
})

// Handle second instance (Windows/Linux)
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', (event, commandLine) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
    const url = commandLine.find(arg => arg.startsWith('dayad://'))
    if (url) handleAuthCallback(url)
  })
}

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
  const tokens = store.get('auth')
  if (tokens) {
    initializeSupabase(tokens)
    mainWindow.loadFile('main.html')
  } else {
    mainWindow.loadFile('login.html')
  }
}

function initiateAuth() {
  authState = crypto.randomBytes(32).toString('hex')
  const authUrl = `https://yourdomain.com/auth/desktop?state=${authState}`
  shell.openExternal(authUrl)
}

function handleAuthCallback(url) {
  try {
    const parsedUrl = new URL(url)
    const params = {
      access_token: parsedUrl.searchParams.get('access_token'),
      refresh_token: parsedUrl.searchParams.get('refresh_token'),
      expires_at: parsedUrl.searchParams.get('expires_at'),
      user_id: parsedUrl.searchParams.get('user_id'),
      email: parsedUrl.searchParams.get('email'),
      state: parsedUrl.searchParams.get('state'),
    }
    
    if (params.state !== authState) {
      console.error('State mismatch')
      return
    }
    
    authState = null
    
    if (!params.access_token || !params.refresh_token) {
      console.error('Missing tokens')
      return
    }
    
    store.set('auth', params)
    initializeSupabase(params)
    mainWindow.loadFile('main.html')
    
  } catch (error) {
    console.error('Error handling callback:', error)
  }
}

function initializeSupabase(tokens) {
  supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    { auth: { persistSession: false } }
  )
  
  supabase.auth.setSession({
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
  })
}

app.whenReady().then(createWindow)
```

## Security Best Practices

1. **Always use HTTPS** for your web authentication pages
2. **Validate the state parameter** to prevent CSRF attacks
3. **Store tokens securely** using platform-specific secure storage
4. **Use short-lived access tokens** and refresh them automatically
5. **Clear tokens on sign out** and when the app is uninstalled
6. **Don't log tokens** or expose them in error messages

## Testing the Flow

1. Start your desktop app
2. Click "Sign In"
3. Browser opens to `https://yourdomain.com/auth/desktop?state=...`
4. Sign in or sign up
5. Browser redirects to `dayad://auth/callback?access_token=...`
6. Desktop app receives the callback and authenticates

## Troubleshooting

### Desktop app doesn't receive the callback

- Make sure the custom URL scheme is registered correctly
- Check that your app is set as the default handler for `dayad://` URLs
- On Windows, check the registry for the protocol handler
- On macOS, check Info.plist for CFBundleURLTypes

### State mismatch error

- Make sure you're storing the state before opening the browser
- Verify the state is being passed correctly through the redirect chain
- Check that the state isn't being cleared prematurely

### Tokens not working

- Verify the tokens are being stored correctly
- Check that the Supabase client is initialized with the correct tokens
- Make sure the tokens haven't expired
- Try refreshing the session with the refresh token

## Next Steps

- Implement automatic token refresh
- Add sign out functionality
- Handle token expiration gracefully
- Add error handling and user feedback
- Implement offline mode with cached data

