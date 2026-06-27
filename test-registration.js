import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

// Helper to load env variables from .env
function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  const content = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  content.split(/\r?\n/).forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const parts = trimmed.split('=');
    if (parts.length >= 2) {
      env[parts[0].trim()] = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
    }
  });
  return env;
}

const env = loadEnv();
console.log(`Connecting to Supabase at: ${env.VITE_SUPABASE_URL}`);
const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);

async function test() {
  const randomEmail = `test.user.${Math.floor(1000 + Math.random() * 9000)}@gmail.com`;
  const password = 'TestPassword123#';
  const name = 'Test User';
  const businessName = 'Test Business LLC';

  console.log(`\nAttempting auth.signUp for email: ${randomEmail}...`);
  try {
    const { data, error } = await supabase.auth.signUp({
      email: randomEmail,
      password: password,
      options: {
        data: {
          name,
          role_id: 1
        }
      }
    });

    if (error) {
      console.error('❌ auth.signUp failed:', error);
      return;
    }

    const authUser = data.user;
    if (!authUser) {
      console.error('❌ auth.signUp succeeded but user is null!');
      return;
    }

    console.log(`✅ auth.signUp succeeded! User ID: ${authUser.id}`);

    console.log('\nAttempting insert to public.users...');
    const { error: userInsertErr } = await supabase.from('users').insert({
      id: authUser.id,
      email: randomEmail,
      role_id: 1,
      active_status: 'active'
    });

    if (userInsertErr) {
      console.error('❌ public.users insert failed:', userInsertErr);
      return;
    }
    console.log('✅ public.users insert succeeded!');

    console.log('\nAttempting insert to public.companies...');
    const { error: companyInsertErr } = await supabase.from('companies').insert({
      user_id: authUser.id,
      name: businessName,
      legal_name: businessName,
      sector: 'General Business Services',
      pan: 'TESTC' + Math.floor(Math.random() * 9000 + 1000) + 'F',
      gst_number: '27TESTC' + Math.floor(Math.random() * 9000 + 1000) + 'F1Z8',
      address: 'Test Address, India',
      employees_count: 5,
      incorporation_date: '2026-06-01'
    });

    if (companyInsertErr) {
      console.error('❌ public.companies insert failed:', companyInsertErr);
      return;
    }
    console.log('✅ public.companies insert succeeded!');
    console.log('🎉 Full registration flow completed successfully in test!');

  } catch (err) {
    console.error('❌ Exception in test:', err);
  }
}

test();
