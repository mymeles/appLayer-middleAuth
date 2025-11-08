# Desktop Authentication Test Script

This script simulates a desktop application authentication flow without needing to build a full desktop app.

## What It Does

1. **Generates a state token** for CSRF protection
2. **Starts a local HTTP server** on port 8888 to receive the callback
3. **Opens your browser** to the authentication page
4. **Captures the callback** with access tokens
5. **Prints all authentication data** to the terminal
6. **Saves tokens to a JSON file** for later use

## Prerequisites

- Bash shell (macOS, Linux, WSL, Git Bash)
- One of the following:
  - `netcat` (nc) - usually pre-installed
  - Python 3 - for fallback server
- Your web app running on `http://localhost:3000`

## Usage

### Basic Usage

```bash
./scripts/test-desktop-auth.sh
```

This will:
1. Start a callback server on port 8888
2. Open your browser to `http://localhost:3000/auth/desktop`
3. Wait for you to sign in
4. Print the received tokens

### Custom Configuration

You can customize the script with environment variables:

```bash
# Use a different auth URL
AUTH_URL=https://yourdomain.com/auth/desktop ./scripts/test-desktop-auth.sh

# Use a different callback port
CALLBACK_PORT=9999 ./scripts/test-desktop-auth.sh

# Combine both
AUTH_URL=https://yourdomain.com/auth/desktop CALLBACK_PORT=9999 ./scripts/test-desktop-auth.sh
```

## Step-by-Step Flow

### 1. Start the Script

```bash
./scripts/test-desktop-auth.sh
```

You'll see:
```
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║        Desktop Authentication Flow Test Script            ║
║                                                            ║
╔════════════════════════════════════════════════════════════╗

▶ Generated state token for CSRF protection
ℹ State: a1b2c3d4e5f6g7h8...

▶ Starting local callback server on port 8888...
✓ Callback server started (using Python)
ℹ Waiting for authentication callback...

▶ Opening browser to authentication page...
```

### 2. Authenticate in Browser

The script will open your browser to the authentication page. You'll see the AOL-themed login page.

- **If you have an account**: Sign in
- **If you don't**: Click "Sign up here!" and create an account

### 3. Callback Received

After successful authentication, the browser will redirect to `http://localhost:8888/callback` and you'll see a success page.

The terminal will show:

```
╔════════════════════════════════════════════════════════════╗
║              Authentication Callback Received              ║
╚════════════════════════════════════════════════════════════╝

ℹ Raw callback URL:
/callback?access_token=eyJhbGc...&refresh_token=...&expires_at=...

▶ Parsing authentication data...

╔════════════════════════════════════════════════════════════╗
║              Authentication Data Received                  ║
╚════════════════════════════════════════════════════════════╝

User ID:
  a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6

Email:
  user@example.com

Access Token:
  eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM...

Refresh Token:
  v1.MRjJ8xN9ZQhBcDeFgHiJkLmNoPqRsTuVwXyZ...

Expires At:
  1699999999 (Mon Nov 14 12:00:00 PST 2023)

State Token:
  a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6

✓ State token verified (CSRF protection passed)

✓ Authentication data saved to: auth_tokens_20231114_120000.json

╔════════════════════════════════════════════════════════════╗
║                    Test Successful!                        ║
╚════════════════════════════════════════════════════════════╝

ℹ You can now use these tokens in your desktop application.
```

### 4. Check the Saved File

The script saves all tokens to a JSON file:

```bash
cat auth_tokens_20231114_120000.json
```

Output:
```json
{
  "user_id": "a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6",
  "email": "user@example.com",
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "v1.MRjJ8xN9ZQhBcDeFgHiJkLmNoPqRsTuVwXyZ...",
  "expires_at": "1699999999",
  "state": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6",
  "received_at": "2023-11-14T20:00:00Z"
}
```

## Using the Tokens

You can use the received tokens to make authenticated API calls:

### With curl

```bash
# Load the tokens
ACCESS_TOKEN=$(cat auth_tokens_*.json | grep access_token | cut -d'"' -f4)

# Make an authenticated request
curl -H "Authorization: Bearer $ACCESS_TOKEN" \
     https://nrtoqnbedpzyfrkixnzo.supabase.co/rest/v1/profiles \
     -H "apikey: your-anon-key"
```

### With JavaScript/Node.js

```javascript
const fs = require('fs')
const { createClient } = require('@supabase/supabase-js')

// Load tokens from file
const tokens = JSON.parse(fs.readFileSync('auth_tokens_20231114_120000.json'))

// Initialize Supabase client
const supabase = createClient(
  'https://nrtoqnbedpzyfrkixnzo.supabase.co',
  'your-anon-key'
)

// Set the session
await supabase.auth.setSession({
  access_token: tokens.access_token,
  refresh_token: tokens.refresh_token,
})

// Make authenticated requests
const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .single()

console.log('Profile:', profile)
```

## Troubleshooting

### Port Already in Use

If port 8888 is already in use:

```bash
CALLBACK_PORT=9999 ./scripts/test-desktop-auth.sh
```

### Browser Doesn't Open

If the browser doesn't open automatically, copy the URL from the terminal and paste it into your browser manually.

### "Connection Refused" Error

Make sure your web app is running:

```bash
pnpm dev:web
```

### No Callback Received

1. Check that the web app is running on `http://localhost:3000`
2. Make sure you completed the sign-in process
3. Check the browser console for errors
4. Verify the callback server is still running

### State Mismatch Error

This means the state token doesn't match. This is a security feature. Try running the script again.

## What This Tests

✅ **State token generation** - CSRF protection  
✅ **Browser redirect flow** - Opens browser correctly  
✅ **Authentication process** - Sign in/sign up works  
✅ **Callback handling** - Receives tokens correctly  
✅ **Token extraction** - Parses all parameters  
✅ **State validation** - Verifies CSRF token  
✅ **Data persistence** - Saves tokens to file  

## Next Steps

After testing with this script:

1. **Verify the tokens work** - Use them to make API calls
2. **Check token expiration** - Tokens expire after 1 hour
3. **Test token refresh** - Use the refresh token to get a new access token
4. **Integrate into desktop app** - Use the example code from `examples/desktop-auth-example.js`

## Advanced Usage

### Test with Production URL

```bash
AUTH_URL=https://yourdomain.com/auth/desktop ./scripts/test-desktop-auth.sh
```

### Multiple Tests

The script creates a new JSON file for each test with a timestamp, so you can run it multiple times without overwriting previous results.

### Debugging

Add `set -x` to the script to see detailed execution:

```bash
bash -x ./scripts/test-desktop-auth.sh
```

## Security Notes

⚠️ **Important**: The saved JSON files contain sensitive tokens. 

- **Don't commit them to git** (already in `.gitignore`)
- **Don't share them** with anyone
- **Delete them** when you're done testing
- **Use them only for testing** in development

## Clean Up

Remove all saved token files:

```bash
rm -f auth_tokens_*.json
```

## Related Documentation

- **[DESKTOP-AUTH-GUIDE.md](../DESKTOP-AUTH-GUIDE.md)** - Full implementation guide
- **[examples/desktop-auth-example.js](../examples/desktop-auth-example.js)** - Desktop app example
- **[examples/README.md](../examples/README.md)** - Quick start guide

