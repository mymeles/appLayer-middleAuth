# Setup Scripts

Automated helper scripts for Milestone 2 setup.

## Scripts

### 1. `setup-env.sh`
**Purpose:** Creates environment files from templates

**What it does:**
- Copies `.env.example` → `.env`
- Copies `apps/web/.env.local.example` → `apps/web/.env.local`
- Checks if files already exist (won't overwrite without confirmation)

**Usage:**
```bash
./scripts/setup-env.sh
# or
npm run setup:env
```

**After running:** You need to manually edit `.env` and `apps/web/.env.local` with your actual Supabase credentials.

---

### 2. `link-supabase.sh`
**Purpose:** Links your local project to your Supabase cloud project

**What it does:**
- Checks if Supabase CLI is installed
- Prompts for your Project Reference ID
- Runs `supabase link --project-ref YOUR_ID`

**Usage:**
```bash
./scripts/link-supabase.sh
# or
npm run setup:link
```

**Requires:**
- Supabase CLI installed
- You must be logged in (`supabase login`)
- Your Project Reference ID (from Supabase Dashboard)

---

### 3. `run-migrations.sh`
**Purpose:** Deploys database schema and RLS policies to your Supabase project

**What it does:**
- Runs `supabase db push`
- Creates tables: `profiles`, `subscriptions`, `usage_credits`
- Applies Row-Level Security policies
- Creates RPC functions

**Usage:**
```bash
./scripts/run-migrations.sh
# or
npm run setup:migrate
```

**Requires:**
- Project must be linked first
- Confirmation prompt before running

**Creates in your database:**
- 3 tables with RLS
- 3 RPC functions
- Auto-triggers for new users

---

### 4. `verify-setup.sh`
**Purpose:** Checks if Milestone 2 setup is complete

**What it does:**
- ✓ Checks if environment files exist
- ✓ Checks if Supabase CLI is installed
- ✓ Checks if Node.js and npm are installed
- ✓ Checks if dependencies are installed
- ✓ Checks if environment variables are configured
- ✓ Checks if logged in to Supabase
- ✓ Checks if project is linked

**Usage:**
```bash
./scripts/verify-setup.sh
# or
npm run setup:verify
```

**Exit codes:**
- 0: All checks passed
- Non-zero: Some checks failed (see output)

---

## Quick Start

Run all setup steps in order:

```bash
# 1. Install dependencies
npm install

# 2. Install Supabase CLI
npm install -g supabase

# 3. Create environment files
npm run setup:env

# 4. Edit .env and apps/web/.env.local with your Supabase credentials
# (Manual step - use your editor)

# 5. Login to Supabase
supabase login

# 6. Link to your project
npm run setup:link

# 7. Run migrations
npm run setup:migrate

# 8. Verify everything
npm run setup:verify
```

---

## NPM Script Aliases

For convenience, these scripts can also be run via npm:

| Script | NPM Alias |
|--------|-----------|
| `./scripts/setup-env.sh` | `npm run setup:env` |
| `./scripts/link-supabase.sh` | `npm run setup:link` |
| `./scripts/run-migrations.sh` | `npm run setup:migrate` |
| `./scripts/verify-setup.sh` | `npm run setup:verify` |

---

## Troubleshooting

### Scripts won't run
```bash
# Make them executable
chmod +x scripts/*.sh
```

### "Command not found: supabase"
```bash
npm install -g supabase
```

### "Project not linked"
```bash
# Run the link script
npm run setup:link
```

### Migration fails
```bash
# Check login status
supabase login

# Check link status
supabase status

# Re-run migration
npm run setup:migrate
```

---

## Files Modified

These scripts create/modify the following files:

**Created:**
- `.env` (from `.env.example`)
- `apps/web/.env.local` (from `apps/web/.env.local.example`)

**Modified:**
- None (scripts are read-only except for initial file creation)

**Database changes:**
- Creates tables in your Supabase project
- Applies RLS policies
- Creates RPC functions

---

## What These Scripts DON'T Do

These scripts **cannot** do the following (you must do these manually):

- ❌ Create Supabase account
- ❌ Create Supabase project
- ❌ Get API credentials
- ❌ Edit environment files with your actual credentials
- ❌ Configure auth providers in Supabase Dashboard
- ❌ Set redirect URLs in Supabase Dashboard

See **MILESTONE-2.md** for these manual steps.

---

## Safety Features

All scripts include:
- ✅ Confirmation prompts before destructive actions
- ✅ Checks for existing files (won't overwrite without asking)
- ✅ Colored output for better readability
- ✅ Clear error messages
- ✅ Exit codes for automation

---

## Contributing

To modify these scripts:

1. Make changes
2. Test thoroughly
3. Update this README if behavior changes
4. Ensure error handling is robust

---

## Support

If you encounter issues:

1. Run `npm run setup:verify` to see what's wrong
2. Check **MILESTONE-2.md** for detailed troubleshooting
3. Review the script output for error messages
