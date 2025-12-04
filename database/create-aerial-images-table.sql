-- Create aerial_images table for storing uploaded aerial imagery
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create the aerial_images table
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

-- Make uploaded_by optional (allow anonymous uploads)
ALTER TABLE public.aerial_images ALTER COLUMN uploaded_by DROP NOT NULL;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_aerial_images_created_at ON public.aerial_images(created_at);
CREATE INDEX IF NOT EXISTS idx_aerial_images_uploaded_by ON public.aerial_images(uploaded_by);

-- Enable Row Level Security (RLS)
ALTER TABLE public.aerial_images ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view aerial images (including anonymous users)
CREATE POLICY "Anyone can view aerial images"
ON public.aerial_images
FOR SELECT
USING (true);

-- Policy: Authenticated and anonymous users can insert aerial images
CREATE POLICY "Authenticated and anonymous users can insert"
ON public.aerial_images
FOR INSERT
WITH CHECK (true);

-- Policy: Users can update their own uploads, or any if anonymous
CREATE POLICY "Users can update their own or any anonymous uploads"
ON public.aerial_images
FOR UPDATE
USING (
  uploaded_by = auth.uid() 
  OR uploaded_by IS NULL 
  OR auth.uid() IS NULL
);

-- Policy: Users can delete their own uploads, or any if anonymous
CREATE POLICY "Users can delete their own or any anonymous uploads"
ON public.aerial_images
FOR DELETE
USING (
  uploaded_by = auth.uid() 
  OR uploaded_by IS NULL 
  OR auth.uid() IS NULL
);

-- Grant permissions
GRANT ALL ON public.aerial_images TO authenticated;
GRANT ALL ON public.aerial_images TO anon;

-- Verify table was created
SELECT 'aerial_images table created successfully!' as message;

-- Show table structure
\d public.aerial_images;
