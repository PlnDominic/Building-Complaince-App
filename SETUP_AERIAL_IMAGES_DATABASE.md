# Quick Setup: Aerial Images Database & Storage

Follow these steps to set up the database table and storage bucket for aerial images.

---

## Step 1: Create the Database Table

1. **Go to Supabase SQL Editor:**
   - Open: https://supabase.com/dashboard/project/_/sql
   - Or: Dashboard → SQL Editor (left sidebar)

2. **Run the SQL script:**
   - Click **"New Query"**
   - Copy and paste the entire contents of `database/create-aerial-images-table.sql`
   - Click **"Run"** or press `Ctrl+Enter`

3. **Verify success:**
   - You should see: "aerial_images table created successfully!"
   - Check under **Database** → **Tables** - you should see `aerial_images`

**Quick SQL (copy and paste this):**

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create aerial_images table
CREATE TABLE IF NOT EXISTS public.aerial_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  bounds JSONB NOT NULL,
  is_georeferenced BOOLEAN DEFAULT false,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Make uploaded_by optional
ALTER TABLE public.aerial_images ALTER COLUMN uploaded_by DROP NOT NULL;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_aerial_images_created_at ON public.aerial_images(created_at);

-- Enable RLS
ALTER TABLE public.aerial_images ENABLE ROW LEVEL SECURITY;

-- Policies for public access
CREATE POLICY "Anyone can view aerial images" ON public.aerial_images FOR SELECT USING (true);
CREATE POLICY "Anyone can insert" ON public.aerial_images FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update" ON public.aerial_images FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete" ON public.aerial_images FOR DELETE USING (true);

-- Grant permissions
GRANT ALL ON public.aerial_images TO authenticated;
GRANT ALL ON public.aerial_images TO anon;
```

---

## Step 2: Create the Storage Bucket

1. **Go to Storage:**
   - Dashboard → Storage (left sidebar)
   - URL: https://supabase.com/dashboard/project/_/storage/buckets

2. **Create new bucket:**
   - Click **"New bucket"**
   - **Name:** `maps`
   - **Public bucket:** ✅ **Check this box** (images must be publicly accessible)
   - Click **"Create bucket"**

3. **Configure bucket policies:**
   - Click on the `maps` bucket
   - Go to **"Policies"** tab
   - Click **"New Policy"**

4. **Add policy for SELECT (read):**
   - Click **"Get started quickly"** → **"Select"**
   - Policy name: `Public read access`
   - **Allowed operations:** SELECT
   - Target roles: `public`
   - Policy definition:
   ```sql
   true
   ```
   - Click **"Review"** → **"Save policy"**

5. **Add policy for INSERT (upload):**
   - Click **"New Policy"**
   - Click **"Get started quickly"** → **"Insert"**
   - Policy name: `Public upload access`
   - Target roles: `public`, `authenticated`
   - Policy definition:
   ```sql
   true
   ```
   - Click **"Review"** → **"Save policy"**

6. **Add policy for DELETE:**
   - Click **"New Policy"**
   - Click **"Get started quickly"** → **"Delete"**
   - Policy name: `Public delete access`
   - Target roles: `public`, `authenticated`
   - Policy definition:
   ```sql
   true
   ```
   - Click **"Review"** → **"Save policy"**

**Alternative: Using SQL for storage policies:**

Go to SQL Editor and run:

```sql
-- Storage policies for maps bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('maps', 'maps', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Allow public read
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
USING (bucket_id = 'maps');

-- Allow public upload
CREATE POLICY "Public upload access"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'maps');

-- Allow public delete
CREATE POLICY "Public delete access"
ON storage.objects FOR DELETE
USING (bucket_id = 'maps');
```

---

## Step 3: Verify Setup

1. **Restart your Next.js development server:**
   ```bash
   # Stop the server (Ctrl+C)
   # Start again
   npm run dev
   ```

2. **Open your application:**
   ```
   http://localhost:3001
   ```

3. **Navigate to Aerial tab:**
   - You should see the upload form
   - No more 500 errors
   - The "Uploaded Aerial Images" section should show "No aerial images uploaded yet."

---

## Step 4: Test Upload

1. **Compress your GeoTIFF** (if you haven't already):
   ```bash
   gdal_translate -outsize 30% 30% -co COMPRESS=JPEG -co JPEG_QUALITY=85 -b 1 -b 2 -b 3 original.tif compressed.tif
   ```

2. **Upload via the app:**
   - Layer Name: "Test Aerial Image"
   - Select your compressed file
   - Enter corner coordinates:
     - **North:** 6.4636
     - **South:** 6.4420
     - **East:** -2.3231
     - **West:** -2.3386
   - Click **"Upload Aerial Image"**

3. **Verify success:**
   - Image appears in "Uploaded Aerial Images" list
   - Click the layers button on the map
   - Your image should appear under "Aerial Images"
   - Click it to display on the map

---

## Troubleshooting

### Still getting 500 error?

**Check your browser console:**
- Press F12 → Console tab
- Look for specific error messages
- Share the error message for more help

**Check Supabase logs:**
- Dashboard → Logs → select "Postgres Logs"
- Look for errors related to `aerial_images` table

### Table exists but can't insert?

**Check RLS policies:**
```sql
-- View existing policies
SELECT * FROM pg_policies WHERE tablename = 'aerial_images';

-- If no policies, re-run the policy creation SQL from Step 1
```

### Storage upload fails?

**Verify bucket exists:**
- Dashboard → Storage
- Confirm `maps` bucket is visible and marked as "Public"

**Check bucket policies:**
- Click `maps` bucket → Policies tab
- Should see at least 3 policies (SELECT, INSERT, DELETE)

### Images not displaying on map?

**Check if images are publicly accessible:**
1. Go to Storage → maps bucket
2. Click on an uploaded image
3. Copy the public URL
4. Open in new browser tab
5. Should display the image (not an error)

---

## Quick Verification Checklist

Before testing, ensure:
- ✅ `aerial_images` table exists in Database → Tables
- ✅ `maps` storage bucket exists in Storage → Buckets
- ✅ `maps` bucket is marked as "Public"
- ✅ Storage policies are set up (at least SELECT, INSERT, DELETE)
- ✅ RLS is enabled on `aerial_images` table with policies
- ✅ Next.js dev server is restarted
- ✅ Browser cache cleared (Ctrl+Shift+R)

---

## Success!

Once setup is complete:
1. The aerial tab should load without errors
2. You can upload compressed GeoTIFF files
3. Uploaded images appear in the list
4. Images can be selected as basemap layers
5. The georeferencing tool works for adjusting position

**You're ready to use the aerial image feature!** 🎉
