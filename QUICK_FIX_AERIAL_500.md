# Quick Fix: 500 Error on Aerial Image Upload

The 500 error occurs because the database table and/or storage bucket for aerial images haven't been set up yet.

## Option 1: Quick Auto-Check (Recommended)

Run this command to verify what's missing:

```bash
npx tsx scripts/verify-aerial-setup.ts
```

This will check:
- ✅ If `aerial_images` table exists
- ✅ If `maps` storage bucket exists
- ✅ If you can upload files
- ✅ If you can insert records

Follow the on-screen instructions for any missing items.

---

## Option 2: Manual Setup

### Step 1: Create Database Table

1. Go to your Supabase Dashboard
2. Click **SQL Editor** (left sidebar)
3. Click **New Query**
4. Copy and paste this SQL:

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

5. Click **Run** (or press Ctrl+Enter)
6. You should see "Success" message

### Step 2: Create Storage Bucket

1. In Supabase Dashboard, click **Storage** (left sidebar)
2. Click **New bucket**
3. Settings:
   - **Name:** `maps`
   - **Public bucket:** ✅ **Check this box**
4. Click **Create bucket**

### Step 3: Configure Storage Policies

1. Click on the `maps` bucket you just created
2. Click the **Policies** tab
3. Click **New Policy** → **For full customization**
4. Add this policy:

**Policy name:** `Public access to maps`
```sql
true
```
**Target roles:** Select both `public` and `authenticated`

**Allowed operations:** Check all boxes (SELECT, INSERT, UPDATE, DELETE)

5. Click **Review** → **Save policy**

### Alternative: SQL for Storage Policies

Or run this in SQL Editor:

```sql
-- Ensure bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('maps', 'maps', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Allow public read
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'maps');

-- Allow public upload
CREATE POLICY "Public upload access"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'maps');

-- Allow public delete
CREATE POLICY "Public delete access"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'maps');
```

---

## Step 4: Verify & Test

1. **Restart your Next.js dev server:**
   ```bash
   # Press Ctrl+C to stop
   npm run dev
   ```

2. **Check browser console:**
   - Open DevTools (F12)
   - Go to Console tab
   - Try uploading again
   - You should now see detailed logs

3. **Look for specific errors:**
   - If you see "Storage upload failed" → Check Step 2 & 3
   - If you see "Database insert failed" → Check Step 1
   - If you see "table does not exist" → Run the SQL from Step 1

4. **Try uploading:**
   - Go to http://localhost:3001
   - Click "Aerial" tab
   - Fill in the form
   - Upload a small test image
   - Should succeed! ✅

---

## Still Getting Errors?

Check your browser console (F12) and terminal logs. The error messages will now be much more detailed and tell you exactly what's wrong.

Common issues:
- **"relation does not exist"** → Table not created. Run SQL from Step 1
- **"Bucket not found"** → Bucket not created. Do Step 2
- **"new row violates row-level security"** → Missing policies. Run SQL from Step 3
- **"permission denied for table"** → Grant permissions with SQL from Step 1

---

## Quick Checklist

Before testing, ensure:
- ✅ `aerial_images` table visible in Dashboard → Database → Tables
- ✅ `maps` bucket visible in Dashboard → Storage
- ✅ `maps` bucket is marked as "Public"
- ✅ Storage policies are configured (at least one policy visible)
- ✅ Dev server restarted
- ✅ Browser cache cleared (Ctrl+Shift+R)

**Need more help?** Share the exact error message from your browser console!
