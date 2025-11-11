// Script to wipe all user data from the database
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')

// Read .env file manually
const envContent = fs.readFileSync('../../.env', 'utf8')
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
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function wipeDatabase() {
  console.log('⚠️  WARNING: This will delete ALL user data from the database!')
  console.log('⚠️  This action cannot be undone!\n')
  
  // Give user 3 seconds to cancel
  console.log('Starting in 3 seconds... Press Ctrl+C to cancel')
  await new Promise(resolve => setTimeout(resolve, 1000))
  console.log('2...')
  await new Promise(resolve => setTimeout(resolve, 1000))
  console.log('1...')
  await new Promise(resolve => setTimeout(resolve, 1000))
  console.log('\n🗑️  Starting database wipe...\n')

  try {
    // Delete in order to respect foreign key constraints
    
    // 1. Delete usage logs
    console.log('Deleting usage_logs...')
    const { error: usageError } = await supabase
      .from('usage_logs')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all
    
    if (usageError) {
      console.error('❌ Error deleting usage_logs:', usageError.message)
    } else {
      console.log('✅ usage_logs deleted')
    }

    // 2. Delete credit transactions
    console.log('Deleting credit_transactions...')
    const { error: transactionsError } = await supabase
      .from('credit_transactions')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    
    if (transactionsError) {
      console.error('❌ Error deleting credit_transactions:', transactionsError.message)
    } else {
      console.log('✅ credit_transactions deleted')
    }

    // 3. Delete API keys
    console.log('Deleting api_keys...')
    const { error: apiKeysError } = await supabase
      .from('api_keys')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    
    if (apiKeysError) {
      console.error('❌ Error deleting api_keys:', apiKeysError.message)
    } else {
      console.log('✅ api_keys deleted')
    }

    // 4. Delete account balances
    console.log('Deleting account_balance...')
    const { error: balanceError } = await supabase
      .from('account_balance')
      .delete()
      .neq('user_id', '00000000-0000-0000-0000-000000000000')
    
    if (balanceError) {
      console.error('❌ Error deleting account_balance:', balanceError.message)
    } else {
      console.log('✅ account_balance deleted')
    }

    // 5. Delete profiles
    console.log('Deleting profiles...')
    const { error: profilesError } = await supabase
      .from('profiles')
      .delete()
      .neq('user_id', '00000000-0000-0000-0000-000000000000')
    
    if (profilesError) {
      console.error('❌ Error deleting profiles:', profilesError.message)
    } else {
      console.log('✅ profiles deleted')
    }

    // 6. Delete auth users (this will cascade delete everything else)
    console.log('\nDeleting auth.users...')
    console.log('⚠️  Note: This requires direct database access via SQL')
    console.log('Run this SQL command in Supabase SQL Editor:')
    console.log('\n---')
    console.log('DELETE FROM auth.users;')
    console.log('---\n')

    console.log('\n✅ Database wipe complete!')
    console.log('⚠️  Remember to also run the SQL command above to delete auth users')
    
  } catch (error) {
    console.error('❌ Error during database wipe:', error)
  }
}

wipeDatabase().catch(console.error)

