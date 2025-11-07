const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://nrtoqnbedpzyfrkixnzo.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ydG9xbmJlZHB6eWZya2l4bnpvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjQ2NzMyOSwiZXhwIjoyMDc4MDQzMzI5fQ.RElm_aSAb5rsm5nsRJe7ILEVBmA_-HFnNNUSREClYTo'

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkBalance() {
  console.log('Checking account balances...\n')
  
  const { data: balances, error: balanceError } = await supabase
    .from('account_balance')
    .select('*')
  
  if (balanceError) {
    console.error('Error fetching balances:', balanceError)
  } else {
    console.log('Account Balances:')
    console.table(balances)
  }
  
  console.log('\nChecking recent transactions...\n')
  
  const { data: transactions, error: txError } = await supabase
    .from('credit_transactions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10)
  
  if (txError) {
    console.error('Error fetching transactions:', txError)
  } else {
    console.log('Recent Transactions:')
    console.table(transactions)
  }
}

checkBalance()

