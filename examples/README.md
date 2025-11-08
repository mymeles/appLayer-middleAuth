# Desktop Authentication Examples

This directory contains example code for integrating authentication with your Dayad Desktop application.

## Files

- **`desktop-auth-example.js`** - Complete Electron example with authentication flow
- **`../DESKTOP-AUTH-GUIDE.md`** - Comprehensive guide for implementing desktop authentication

## Quick Start

### 1. Install Dependencies

```bash
npm install electron electron-store @supabase/supabase-js
```

### 2. Configure Your App

Update the configuration in `desktop-auth-example.js`:

```javascript
const CONFIG = {
  supabaseUrl: 'https://your-project.supabase.co',
  supabaseAnonKey: 'your-anon-key',
  authWebUrl: 'https://yourdomain.com/auth/desktop',
  customProtocol: 'dayad',
}
```

### 3. Register the Custom Protocol

The example automatically registers the `dayad://` protocol when the app starts.

### 4. Test the Flow

1. Run your desktop app
2. Click "Sign In" (calls `initiateAuth()`)
3. Browser opens to the web auth page
4. Sign in or sign up
5. Browser redirects to `dayad://auth/callback?access_token=...`
6. Desktop app receives the callback and authenticates

## Authentication Flow

```
Desktop App → Browser (Web Auth) → Desktop App (Authenticated)
```

### Step-by-Step

1. **User clicks "Sign In"**
   - App generates a random state token
   - Opens browser to `https://yourdomain.com/auth/desktop?state=xyz`

2. **User authenticates in browser**
   - Signs up or logs in
   - Web app validates credentials

3. **Browser redirects to desktop app**
   - Redirects to `dayad://auth/callback?access_token=...&state=xyz`
   - Desktop app receives the deep link

4. **Desktop app validates and stores tokens**
   - Verifies state token (CSRF protection)
   - Stores tokens securely
   - Initializes Supabase client
   - Navigates to main screen

## Key Functions

### `initiateAuth()`
Opens the browser to start the authentication flow.

```javascript
// In your login screen
document.getElementById('sign-in-btn').addEventListener('click', () => {
  initiateAuth()
})
```

### `isAuthenticated()`
Checks if the user is currently authenticated.

```javascript
const authenticated = await isAuthenticated()
if (authenticated) {
  // User is logged in
} else {
  // Show login screen
}
```

### `signOut()`
Signs out the user and clears stored tokens.

```javascript
document.getElementById('sign-out-btn').addEventListener('click', () => {
  signOut()
})
```

### `getUserProfile()`
Fetches the user's profile from Supabase.

```javascript
const profile = await getUserProfile()
console.log('User:', profile.display_name)
```

### `getAccountBalance()`
Fetches the user's account balance.

```javascript
const balance = await getAccountBalance()
console.log('Balance: $', balance.balance_usd)
```

## Security Best Practices

1. **Use HTTPS** for your web authentication pages in production
2. **Validate state tokens** to prevent CSRF attacks
3. **Store tokens securely** using `electron-store` with encryption
4. **Don't log tokens** or expose them in error messages
5. **Implement token refresh** to keep sessions alive
6. **Clear tokens on sign out** and app uninstall

## Platform-Specific Notes

### macOS
- Deep links are handled via the `open-url` event
- Protocol registration happens automatically

### Windows
- Deep links are handled via command line arguments
- Requires single instance lock to prevent multiple app instances
- Protocol registration requires admin privileges on first run

### Linux
- Similar to Windows
- May require manual `.desktop` file configuration

## Troubleshooting

### "Protocol not registered" error

Make sure you're calling `app.setAsDefaultProtocolClient('dayad')` before `app.whenReady()`.

### Desktop app doesn't receive the callback

1. Check that the protocol is registered:
   - macOS: Check Info.plist
   - Windows: Check registry under `HKEY_CLASSES_ROOT\dayad`
   - Linux: Check `.desktop` file

2. Verify the redirect URL in Supabase:
   - Go to Supabase Dashboard → Authentication → URL Configuration
   - Add `dayad://auth/callback` to the allowed redirect URLs

### State mismatch error

This is a security feature. Make sure:
- The state token is generated before opening the browser
- The state is passed correctly through the redirect chain
- The state isn't cleared before validation

### Tokens not working

1. Check that tokens are being stored correctly
2. Verify the Supabase client is initialized with the tokens
3. Check token expiration
4. Try refreshing the session

## Example HTML Files

### login.html

```html
<!DOCTYPE html>
<html>
<head>
  <title>Dayad Desktop - Login</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
      margin: 0;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }
    .login-box {
      background: white;
      padding: 40px;
      border-radius: 10px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
      text-align: center;
    }
    button {
      background: #667eea;
      color: white;
      border: none;
      padding: 12px 30px;
      border-radius: 5px;
      font-size: 16px;
      cursor: pointer;
    }
    button:hover {
      background: #5568d3;
    }
  </style>
</head>
<body>
  <div class="login-box">
    <h1>Welcome to Dayad</h1>
    <p>Sign in to get started</p>
    <button id="sign-in-btn">Sign In with Browser</button>
  </div>
  
  <script>
    const { initiateAuth } = require('./desktop-auth-example')
    
    document.getElementById('sign-in-btn').addEventListener('click', () => {
      initiateAuth()
    })
  </script>
</body>
</html>
```

### main.html

```html
<!DOCTYPE html>
<html>
<head>
  <title>Dayad Desktop</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 0;
      padding: 20px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      background: #f5f5f5;
      border-radius: 5px;
      margin-bottom: 20px;
    }
    button {
      background: #667eea;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 5px;
      cursor: pointer;
    }
    button:hover {
      background: #5568d3;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Dayad Desktop</h1>
      <p id="user-info">Loading...</p>
    </div>
    <button id="sign-out-btn">Sign Out</button>
  </div>
  
  <div id="content">
    <h2>Account Balance</h2>
    <p id="balance">Loading...</p>
  </div>
  
  <script>
    const { signOut, getUserProfile, getAccountBalance } = require('./desktop-auth-example')
    
    // Load user data
    async function loadUserData() {
      try {
        const profile = await getUserProfile()
        const balance = await getAccountBalance()
        
        document.getElementById('user-info').textContent = 
          `Signed in as ${profile.display_name || profile.email}`
        
        document.getElementById('balance').textContent = 
          `$${balance.balance_usd.toFixed(2)}`
      } catch (error) {
        console.error('Error loading user data:', error)
      }
    }
    
    // Sign out button
    document.getElementById('sign-out-btn').addEventListener('click', () => {
      signOut()
    })
    
    // Load data on page load
    loadUserData()
  </script>
</body>
</html>
```

## Next Steps

1. **Customize the UI** - Replace the example HTML with your own design
2. **Add error handling** - Show user-friendly error messages
3. **Implement offline mode** - Cache data for offline use
4. **Add auto-update** - Use electron-updater for automatic updates
5. **Build and distribute** - Package your app with electron-builder

## Resources

- [Electron Documentation](https://www.electronjs.org/docs)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript)
- [electron-store](https://github.com/sindresorhus/electron-store)
- [Deep Linking Guide](https://www.electronjs.org/docs/latest/tutorial/launch-app-from-url-in-another-app)

## Support

For issues or questions:
1. Check the [DESKTOP-AUTH-GUIDE.md](../DESKTOP-AUTH-GUIDE.md)
2. Review the troubleshooting section above
3. Check Supabase logs in the dashboard
4. Verify your redirect URLs are configured correctly

