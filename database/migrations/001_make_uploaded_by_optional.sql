-- Migration: Make uploaded_by column optional for anonymous uploads
-- This allows the landing page to work without authentication

-- Make uploaded_by nullable in shapefile_uploads table
ALTER TABLE IF EXISTS public.shapefile_uploads 
ALTER COLUMN uploaded_by DROP NOT NULL;
