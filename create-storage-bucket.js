import pg from 'pg';

const { Client } = pg;
const dbPassword = 'IDBI@2026Secure#987';
const connectionString = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.kuvthwxoptxgfpxabizh.supabase.co:5432/postgres`;

async function main() {
  console.log('Connecting to PostgreSQL to check/create storage bucket...');
  const pgClient = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  
  try {
    await pgClient.connect();
    console.log('Connected.');

    // Check if the buckets table exists and check its content
    const res = await pgClient.query("SELECT * FROM storage.buckets WHERE id = 'uploaded_documents'");
    if (res.rows.length > 0) {
      console.log('✅ Bucket "uploaded_documents" already exists.');
    } else {
      console.log('Bucket "uploaded_documents" not found. Inserting directly into storage.buckets...');
      await pgClient.query(`
        INSERT INTO storage.buckets (id, name, public, created_at, updated_at)
        VALUES ('uploaded_documents', 'uploaded_documents', true, now(), now())
      `);
      console.log('✅ Bucket "uploaded_documents" created successfully in storage.buckets!');
    }

    // Now, let's make sure there is a storage policy for uploads.
    // Usually Supabase handles storage via RLS policies on storage.objects.
    // Let's check if there is an RLS policy or if we can make it permissive.
    console.log('Checking storage.objects policies...');
    const policiesRes = await pgClient.query("SELECT * FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'");
    console.log(`Found ${policiesRes.rows.length} policies on storage.objects.`);
    
    // Insert a permissive policy if none exist
    if (policiesRes.rows.length === 0) {
      console.log('Creating public policies for storage.objects...');
      await pgClient.query(`
        ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
        CREATE POLICY "Allow public access to storage" ON storage.objects FOR ALL USING (true) WITH CHECK (true);
      `);
      console.log('✅ Permissive storage policy created!');
    } else {
      console.log('Policies present on storage.objects:');
      for (const p of policiesRes.rows) {
        console.log(`- Policy: ${p.policyname}`);
      }
      
      // Let's make sure we have a policy that allows everything
      const hasAll = policiesRes.rows.some(p => p.policyname === 'Allow public access to storage');
      if (!hasAll) {
        console.log('Adding "Allow public access to storage" policy for convenience...');
        try {
          await pgClient.query(`
            CREATE POLICY "Allow public access to storage" ON storage.objects FOR ALL USING (true) WITH CHECK (true);
            console.log('✅ Public storage policy added!');
          `);
        } catch (e) {
          console.log(`Could not add policy (might already exist under different name): ${e.message}`);
        }
      }
    }

  } catch (err) {
    console.error('Error creating bucket/policies:', err);
  } finally {
    await pgClient.end();
  }
}

main();
