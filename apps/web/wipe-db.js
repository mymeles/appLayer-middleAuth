// Script to wipe all user + auth data from the database
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Load env vars from repo root .env
const envContent = fs.readFileSync(path.join(__dirname, '../../.env'), 'utf8')
const envVars = {}
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^#=]+)=(.*)$/)
  if (match) {
    envVars[match[1].trim()] = match[2].trim()
  }
})

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = envVars.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)
const authAdminBaseUrl = `${supabaseUrl.replace(/\/$/, '')}/auth/v1/admin/users`
const authAdminHeaders = {
  apikey: supabaseServiceKey,
  Authorization: `Bearer ${supabaseServiceKey}`,
  'Content-Type': 'application/json',
}

async function deleteAllRows(table, filterColumn = 'id') {
  const { error } = await supabase.from(table).delete().neq(filterColumn, '00000000-0000-0000-0000-000000000000')
  if (error) throw new Error(`Error deleting from ${table}: ${error.message}`)
}

async function deleteProfiles() {
  const { error } = await supabase.from('profiles').delete().neq('user_id', '00000000-0000-0000-0000-000000000000')
  if (error) throw new Error(`Error deleting profiles: ${error.message}`)
}

async function deleteAccountBalance() {
  const { error } = await supabase.from('account_balance').delete().neq('user_id', '00000000-0000-0000-0000-000000000000')
  if (error) throw new Error(`Error deleting account_balance: ${error.message}`)
}

async function hardDeleteAuthUser(userId) {
  const response = await fetch(`${authAdminBaseUrl}/${userId}?should_soft_delete=false`, {
    method: 'DELETE',
    headers: authAdminHeaders,
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(body || `HTTP ${response.status}`)
  }
}

async function wipeAuthUsers() {
  console.log('\nDeleting auth users via Supabase Admin API...')
  const perPage = 1000
  let page = 1
  let deleted = 0

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage })
    if (error) throw new Error(`Error listing auth users: ${error.message}`)

    if (!data?.users?.length) break

    for (const user of data.users) {
      try {
        await hardDeleteAuthUser(user.id)
        deleted += 1
      } catch (deleteError) {
        console.error(`❌ Failed to delete auth user ${user.id}:`, deleteError.message)
      }
    }

    if (data.users.length < perPage) break
    page += 1
  }

  console.log(`✅ Deleted ${deleted} auth user(s)`)
}

async function wipeDatabase() {
  console.log('⚠️  WARNING: This will delete ALL user data from the database!')
  console.log('⚠️  This action cannot be undone!\n')

  console.log('Starting in 3 seconds... Press Ctrl+C to cancel')
  for (const count of ['3', '2', '1']) {
    console.log(`${count}...`)
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  console.log('\n🗑️  Starting database wipe...\n')

  try {
    console.log('Deleting usage_logs...')
    await deleteAllRows('usage_logs')
    console.log('✅ usage_logs deleted')

    console.log('Deleting credit_transactions...')
    await deleteAllRows('credit_transactions')
    console.log('✅ credit_transactions deleted')

    console.log('Deleting subscriptions...')
    await deleteAllRows('subscriptions', 'user_id')
    console.log('✅ subscriptions deleted')

    console.log('Deleting api_keys...')
    await deleteAllRows('api_keys')
    console.log('✅ api_keys deleted')

    console.log('Deleting account_balance...')
    await deleteAccountBalance()
    console.log('✅ account_balance deleted')

    console.log('Deleting profiles...')
    await deleteProfiles()
    console.log('✅ profiles deleted')

    await wipeAuthUsers()

    console.log('\n✅ Database wipe complete!')
    console.log('👉 Reminder: clear browser local-storage/session for your app domain to drop cached sessions.')
  } catch (error) {
    console.error('❌ Error during database wipe:', error.message)
    process.exit(1)
  }
}

wipeDatabase().catch((err) => {
  console.error('Unexpected error:', err)
  process.exit(1)
})
