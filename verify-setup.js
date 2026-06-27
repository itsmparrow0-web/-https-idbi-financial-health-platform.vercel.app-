import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

// Helper to parse .env file
function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    console.error('❌ .env file not found.');
    process.exit(1);
  }

  const content = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  content.split(/\r?\n/).forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const parts = trimmed.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
      env[key] = val;
    }
  });
  return env;
}

async function verifyAndSeed() {
  const env = loadEnv();
  const url = env.VITE_SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY;

  if (!url || url.includes('your-project-id') || !anonKey || anonKey.includes('your-supabase-anon-key')) {
    console.error('❌ Active Supabase credentials not found in .env.');
    console.error('Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY with your live credentials first.');
    process.exit(1);
  }

  console.log(`Connecting to Supabase at: ${url}...`);
  const supabase = createClient(url, anonKey);

  const tables = [
    'roles', 'users', 'companies', 'company_profiles', 'officers',
    'applications', 'uploaded_documents', 'gst_records', 'bank_accounts',
    'invoices', 'upi_transactions', 'financial_reports', 'ai_credit_reports',
    'approvals', 'audit_logs', 'notifications'
  ];

  console.log('\n--- 📂 Verifying Database Tables ---');
  let missingTables = 0;
  for (const table of tables) {
    try {
      const { error } = await supabase.from(table).select('*').limit(1);
      if (error && error.code === 'P0001') {
        // RLS or permission issue but table exists
        console.log(`✅ Table "${table}": Accessible (RLS Active)`);
      } else if (error) {
        throw error;
      } else {
        console.log(`✅ Table "${table}": Accessible`);
      }
    } catch (err) {
      console.error(`❌ Table "${table}": Failed to query - ${err.message || JSON.stringify(err)}`);
      missingTables++;
    }
  }

  console.log('\n--- 🪣 Verifying Storage Buckets ---');
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) throw error;
    
    const docBucket = buckets.find(b => b.name === 'uploaded_documents');
    if (docBucket) {
      console.log('✅ Storage Bucket "uploaded_documents": Found and Active');
    } else {
      console.log('❌ Storage Bucket "uploaded_documents": Not Found');
      console.log('Attempting to create "uploaded_documents" storage bucket...');
      const { error: createErr } = await supabase.storage.createBucket('uploaded_documents', { public: true });
      if (createErr) {
        console.error(`❌ Failed to create bucket: ${createErr.message}`);
      } else {
        console.log('✅ Storage Bucket "uploaded_documents": Created successfully');
      }
    }
  } catch (err) {
    console.error(`❌ Storage verification failed: ${err.message}`);
  }

  console.log('\n--- 🔑 Checking/Inserting Seed Data ---');
  try {
    // Check if we already have an MSME user in users table to seed against
    const { data: userList } = await supabase.from('users').select('id, email').eq('role_id', 1).limit(1);
    
    if (userList && userList.length > 0) {
      const targetUser = userList[0];
      console.log(`Found registered MSME user: ${targetUser.email} (ID: ${targetUser.id})`);
      console.log('Triggering database seeding routine...');
      
      // Dynamically import seed routine from compiled dist or src
      // To run natively, we can re-implement the seed insert directly or call it.
      // Let's call the seedSupabaseDatabase function from the client.
      const clientModule = await import('./src/db/supabaseClient.js');
      const ok = await clientModule.seedSupabaseDatabase(targetUser.id, targetUser.email);
      if (ok) {
        console.log('✅ Database seeded successfully!');
      } else {
        console.error('❌ Database seeding failed.');
      }
    } else {
      console.log('ℹ️ No registered MSME users found in the database.');
      console.log('Please register an account in the application UI, then run this script or click "Seed Database" in the Admin Dashboard to populate it.');
    }
  } catch (err) {
    console.error(`❌ Seeding failed: ${err.message}`);
  }

  console.log('\nVerification complete.');
}

verifyAndSeed();
