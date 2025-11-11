// Test script to verify database schema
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

async function testSchema() {
  console.log('🔍 Testing database schema...\n')

  // Test 1: Check if profiles table has litellm_key column
  console.log('Test 1: Checking profiles table schema')
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .limit(1)

  if (profilesError) {
    console.error('❌ Error querying profiles:', profilesError.message)
  } else {
    console.log('✅ Profiles table accessible')
    if (profiles && profiles.length > 0) {
      const columns = Object.keys(profiles[0])
      console.log('   Columns:', columns.join(', '))
      if (columns.includes('litellm_key')) {
        console.log('   ✅ litellm_key column exists')
      } else {
        console.log('   ❌ litellm_key column MISSING')
      }
    }
  }

  // Test 2: Check api_keys table
  console.log('\nTest 2: Checking api_keys table')
  const { data: apiKeys, error: apiKeysError } = await supabase
    .from('api_keys')
    .select('*')
    .limit(1)

  if (apiKeysError) {
    console.error('❌ Error querying api_keys:', apiKeysError.message)
  } else {
    console.log('✅ api_keys table accessible')
    if (apiKeys && apiKeys.length > 0) {
      const columns = Object.keys(apiKeys[0])
      console.log('   Columns:', columns.join(', '))
    }
  }

  // Test 3: Check account_balance table
  console.log('\nTest 3: Checking account_balance table')
  const { data: balances, error: balancesError } = await supabase
    .from('account_balance')
    .select('*')
    .limit(1)

  if (balancesError) {
    console.error('❌ Error querying account_balance:', balancesError.message)
  } else {
    console.log('✅ account_balance table accessible')
    if (balances && balances.length > 0) {
      const columns = Object.keys(balances[0])
      console.log('   Columns:', columns.join(', '))
    }
  }

  // Test 4: List all users and their keys
  console.log('\nTest 4: Listing users and their LiteLLM keys')
  const { data: allProfiles, error: allProfilesError } = await supabase
    .from('profiles')
    .select('user_id, display_name, litellm_key')
    .limit(10)

  if (allProfilesError) {
    console.error('❌ Error listing profiles:', allProfilesError.message)
  } else {
    console.log(`✅ Found ${allProfiles.length} users:`)
    allProfiles.forEach((profile, index) => {
      console.log(`   ${index + 1}. ${profile.display_name || 'No name'}`)
      console.log(`      User ID: ${profile.user_id}`)
      console.log(`      LiteLLM Key: ${profile.litellm_key ? profile.litellm_key.substring(0, 20) + '...' : 'NOT SET ❌'}`)
    })
  }

  console.log('\n✅ Schema test complete')
}

testSchema().catch(console.error)

