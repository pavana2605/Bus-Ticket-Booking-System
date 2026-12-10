const path = require('path');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.'
  );
}

const supabase =
  supabaseUrl && supabaseServiceRoleKey
    ? createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

async function testConnection() {
  if (!supabase) {
    return false;
  }

  const { error } = await supabase
    .from('buses')
    .select('bus_id')
    .limit(1);

  if (error) {
    console.error('Supabase connection check failed:', error.message);
    if (error.code === '42501') {
      console.error(
        'Database permission error (42501): Run the required GRANT statements for service_role in Supabase SQL Editor.'
      );
    }
    return false;
  }

  console.log('Supabase connected successfully.');
  return true;
}

module.exports = { supabase, testConnection };