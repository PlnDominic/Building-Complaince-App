/**
 * Verification script to check if aerial images setup is complete
 * Run with: npx tsx scripts/verify-aerial-setup.ts
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function verifySetup() {
  console.log('🔍 Verifying aerial images setup...\n');
  
  let hasErrors = false;

  // Check 1: Verify aerial_images table exists
  console.log('1️⃣ Checking aerial_images table...');
  const { data: tableData, error: tableError } = await supabase
    .from('aerial_images')
    .select('id')
    .limit(1);

  if (tableError) {
    console.error('   ❌ Table does not exist or is not accessible');
    console.error(`   Error: ${tableError.message}`);
    console.error('   👉 Run the SQL script: database/create-aerial-images-table.sql');
    hasErrors = true;
  } else {
    console.log('   ✅ Table exists and is accessible');
  }

  // Check 2: Verify maps storage bucket exists
  console.log('\n2️⃣ Checking maps storage bucket...');
  const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
  
  if (bucketError) {
    console.error('   ❌ Cannot access storage');
    console.error(`   Error: ${bucketError.message}`);
    hasErrors = true;
  } else {
    const mapsBucket = buckets?.find(b => b.name === 'maps');
    if (!mapsBucket) {
      console.error('   ❌ "maps" bucket does not exist');
      console.error('   👉 Create it in Supabase Dashboard > Storage > New bucket');
      console.error('   👉 Make sure to check "Public bucket"');
      hasErrors = true;
    } else {
      console.log('   ✅ "maps" bucket exists');
      if (mapsBucket.public) {
        console.log('   ✅ Bucket is public');
      } else {
        console.error('   ⚠️  Bucket is not public - images may not be accessible');
        hasErrors = true;
      }
    }
  }

  // Check 3: Test file upload
  console.log('\n3️⃣ Testing file upload...');
  const testFile = new Blob(['test'], { type: 'text/plain' });
  const testPath = `test-${Date.now()}.txt`;
  
  const { error: uploadError } = await supabase.storage
    .from('maps')
    .upload(testPath, testFile);

  if (uploadError) {
    console.error('   ❌ Cannot upload to bucket');
    console.error(`   Error: ${uploadError.message}`);
    console.error('   👉 Check storage policies in Supabase Dashboard');
    hasErrors = true;
  } else {
    console.log('   ✅ Upload successful');
    
    // Clean up test file
    await supabase.storage.from('maps').remove([testPath]);
    console.log('   ✅ Cleanup successful');
  }

  // Check 4: Test database insert
  console.log('\n4️⃣ Testing database insert...');
  const testData = {
    name: 'Test Image',
    file_path: 'https://example.com/test.jpg',
    file_size: 1024,
    bounds: { north: 1, south: 0, east: 1, west: 0 },
    is_georeferenced: false,
  };

  const { data: insertData, error: insertError } = await supabase
    .from('aerial_images')
    .insert(testData)
    .select()
    .single();

  if (insertError) {
    console.error('   ❌ Cannot insert into database');
    console.error(`   Error: ${insertError.message}`);
    console.error('   👉 Check RLS policies on aerial_images table');
    hasErrors = true;
  } else {
    console.log('   ✅ Insert successful');
    
    // Clean up test record
    await supabase.from('aerial_images').delete().eq('id', insertData.id);
    console.log('   ✅ Cleanup successful');
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  if (hasErrors) {
    console.log('❌ Setup is INCOMPLETE');
    console.log('\n📋 Next steps:');
    console.log('1. Go to Supabase Dashboard: ' + supabaseUrl.replace(/\/$/, ''));
    console.log('2. Follow instructions in: SETUP_AERIAL_IMAGES_DATABASE.md');
    process.exit(1);
  } else {
    console.log('✅ Setup is COMPLETE!');
    console.log('\n🎉 You can now upload aerial images!');
    process.exit(0);
  }
}

verifySetup().catch(err => {
  console.error('\n💥 Unexpected error:', err);
  process.exit(1);
});
