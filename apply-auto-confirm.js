import pg from 'pg';

const { Client } = pg;
const dbPassword = 'IDBI@2026Secure#987';
const connectionString = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.kuvthwxoptxgfpxabizh.supabase.co:5432/postgres`;

async function main() {
  console.log('Connecting to PostgreSQL to create auto-confirm trigger...');
  const pgClient = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  
  try {
    await pgClient.connect();
    console.log('Connected.');

    console.log('Creating trigger function...');
    await pgClient.query(`
      CREATE OR REPLACE FUNCTION public.auto_confirm_email()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.email_confirmed_at := COALESCE(NEW.email_confirmed_at, NOW());
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `);

    console.log('Dropping existing trigger if exists...');
    await pgClient.query(`
      DROP TRIGGER IF EXISTS tr_auto_confirm_email ON auth.users;
    `);

    console.log('Creating trigger...');
    await pgClient.query(`
      CREATE TRIGGER tr_auto_confirm_email
      BEFORE INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION public.auto_confirm_email();
    `);

    console.log('✅ Auto-confirm trigger created successfully!');
  } catch (err) {
    console.error('Error creating trigger:', err);
  } finally {
    await pgClient.end();
  }
}

main();
