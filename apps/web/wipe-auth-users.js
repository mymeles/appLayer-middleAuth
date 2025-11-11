// Script to delete all auth users via Supabase Admin API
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

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function deleteAllAuthUsers() {
  console.log('⚠️  Deleting all auth users...\n')

  try {
    // Get all users
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers()
    
    if (listError) {
      console.error('❌ Error listing users:', listError.message)
      return
    }

    console.log(`Found ${users.length} users to delete\n`)

    // Delete each user
    for (const user of users) {
      console.log(`Deleting user: ${user.email || user.id}`)
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
      
      if (deleteError) {
        console.error(`  ❌ Error deleting user ${user.id}:`, deleteError.message)
      } else {
        console.log(`  ✅ Deleted`)
      }
    }

    console.log('\n✅ All auth users deleted!')
    
  } catch (error) {
    console.error('❌ Error:', error)
  }
}

deleteAllAuthUsers().catch(console.error)

