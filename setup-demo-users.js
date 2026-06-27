import pg from 'pg';

const { Client } = pg;

const dbPassword = 'IDBI@2026Secure#987';
const connectionString = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.kuvthwxoptxgfpxabizh.supabase.co:5432/postgres`;

const usersToCreate = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'vanguard.demo@idbi.com',
    name: 'Vanguard Tech Solutions Pvt Ltd',
    role: 'msme'
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'karan.demo@idbi.com',
    name: 'Karan Textiles',
    role: 'msme'
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'apex.demo@idbi.com',
    name: 'Apex Logistics',
    role: 'msme'
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    email: 'officer.demo@idbi.com',
    name: 'Credit Officer',
    role: 'officer'
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    email: 'admin.demo@idbi.com',
    name: 'System Admin',
    role: 'admin'
  }
];

async function setup() {
  console.log('Connecting to PostgreSQL database to setup demo users...');
  const pgClient = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  
  try {
    await pgClient.connect();
    console.log('Connected to DB.');

    for (const u of usersToCreate) {
      console.log(`Processing ${u.email}...`);
      
      // Clean up existing if any (to avoid conflict on email/id)
      await pgClient.query('DELETE FROM auth.users WHERE id = $1 OR email = $2', [u.id, u.email]);
      
      // Insert into auth.users
      await pgClient.query(`
        INSERT INTO auth.users (id, email, email_confirmed_at, role, aud, raw_app_meta_data, raw_user_meta_data)
        VALUES ($1, $2, now(), 'authenticated', 'authenticated', '{"provider":"email","providers":["email"]}', $3)
      `, [u.id, u.email, JSON.stringify({ name: u.name })]);

      console.log(`✅ Provisioned ${u.email} in auth.users.`);
    }

    console.log('Demo auth.users setup completed successfully.');
  } catch (err) {
    console.error('Error setting up demo auth users:', err);
  } finally {
    await pgClient.end();
  }
}

setup();
