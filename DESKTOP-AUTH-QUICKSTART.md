# Desktop Authentication - Quick Start

Test the desktop authentication flow in **under 2 minutes** without building a desktop app!

## 🚀 Quick Test (No Desktop App Needed)

### 1. Start Your Web App

```bash
npm run dev:web
```

### 2. Run the Test Script

```bash
./scripts/test-desktop-auth.sh
```

### 3. Sign In

The script will:
- ✅ Open your browser automatically
- ✅ Show the AOL-themed login page
- ✅ Wait for you to authenticate

### 4. See the Results

After signing in, the terminal will display:

```
╔════════════════════════════════════════════════════════════╗
║              Authentication Data Received                  ║
╚════════════════════════════════════════════════════════════╝

User ID:
  a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6

Email:
  user@example.com

Access Token:
  eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Refresh Token:
  v1.MRjJ8xN9ZQhBcDeFgHiJkLmNoPqRsTuVwXyZ...

✓ State token verified (CSRF protection passed)
✓ Authentication data saved to: auth_tokens_20231114_120000.json
```

**That's it!** You've successfully tested the desktop authentication flow. 🎉

## 📁 What You Get

The script creates a JSON file with all your tokens:

```json
{
  "user_id": "...",
  "email": "user@example.com",
  "access_token": "...",
  "refresh_token": "...",
  "expires_at": "1699999999",
  "state": "...",
  "received_at": "2023-11-14T20:00:00Z"
}
```

## 🔧 Use the Tokens

### Quick Test with curl

```bash
# Extract the access token
ACCESS_TOKEN=$(cat auth_tokens_*.json | grep access_token | cut -d'"' -f4)

# Make an authenticated request
curl -H "Authorization: Bearer $ACCESS_TOKEN" \
     https://nrtoqnbedpzyfrkixnzo.supabase.co/rest/v1/profiles \
     -H "apikey: your-anon-key"
```

### Use in Your Desktop App

Copy the example code from `examples/desktop-auth-example.js` and use the tokens!

## 📚 Full Documentation

- **[scripts/TEST-DESKTOP-AUTH.md](scripts/TEST-DESKTOP-AUTH.md)** - Detailed test script guide
- **[DESKTOP-AUTH-GUIDE.md](DESKTOP-AUTH-GUIDE.md)** - Complete implementation guide
- **[examples/README.md](examples/README.md)** - Desktop app examples

## 🎯 Next Steps

### For Testing
1. ✅ Run the test script (you just did this!)
2. ✅ Verify tokens work with API calls
3. ✅ Test token refresh

### For Production
1. 📱 Build your desktop app (Electron, Tauri, etc.)
2. 🔗 Register the `dayad://` protocol
3. 🔐 Implement secure token storage
4. 🚀 Deploy and distribute

## 🐛 Troubleshooting

### Script won't run
```bash
chmod +x scripts/test-desktop-auth.sh
```

### Port 8888 in use
```bash
CALLBACK_PORT=9999 ./scripts/test-desktop-auth.sh
```

### Browser doesn't open
Copy the URL from the terminal and paste it into your browser.

### No callback received
Make sure your web app is running on `http://localhost:3000`

## 🔒 Security

⚠️ **Important**: The JSON files contain sensitive tokens!

- Don't commit them to git (already in `.gitignore`)
- Don't share them
- Delete them when done: `rm -f auth_tokens_*.json`

## ✨ What This Tests

✅ Complete OAuth-style redirect flow  
✅ State token generation (CSRF protection)  
✅ Browser authentication  
✅ Callback handling  
✅ Token extraction and validation  
✅ Data persistence  

## 🎓 Learn More

The test script simulates exactly what your desktop app will do:

1. **Generate state token** → Prevents CSRF attacks
2. **Open browser** → User authenticates on web
3. **Receive callback** → Get tokens via redirect
4. **Validate state** → Verify it's the same request
5. **Store tokens** → Save for API calls
6. **Make requests** → Use tokens to access user data

This is the same flow used by:
- GitHub Desktop
- Slack Desktop
- Discord Desktop
- VS Code
- And many other desktop apps!

---

**Ready to build your desktop app?** Check out `examples/desktop-auth-example.js` for a complete Electron implementation!

