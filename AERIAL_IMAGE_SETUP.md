# Aerial Image Basemap Setup Guide

This guide will help you set up and use the aerial image basemap feature in your GIS mapping application.

## Overview

The aerial image feature allows you to:
- Upload aerial/satellite images (JPEG, PNG, GeoTIFF)
- Manually georeference images by setting corner coordinates
- Use uploaded images as basemap layers
- Store up to 5GB of imagery

## Prerequisites

- Supabase project set up
- Database schema applied (enhanced-schema.sql)
- Next.js application running

## 1. Set Up Supabase Storage

### Create Storage Bucket

1. Go to your Supabase dashboard: https://supabase.com/dashboard
2. Select your project
3. Navigate to **Storage** in the left sidebar
4. Click **Create a new bucket**
5. Configure the bucket:
   - **Name**: `maps`
   - **Public bucket**: ✅ Enable (images need to be publicly accessible for map display)
   - **File size limit**: 5GB
   - **Allowed MIME types**: Leave empty or specify: `image/jpeg,image/png,image/tiff,image/tif`
6. Click **Create bucket**

### Configure Storage Policies

By default, your bucket needs proper policies to allow uploads and public reads.

1. In the Storage section, click on the `maps` bucket
2. Go to **Policies** tab
3. Click **New Policy**

#### Policy 1: Allow Public Read Access
```sql
-- Policy name: Public read access
-- Allowed operations: SELECT
-- Policy definition:
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
USING (bucket_id = 'maps');
```

#### Policy 2: Allow Authenticated Uploads
```sql
-- Policy name: Allow authenticated uploads
-- Allowed operations: INSERT
-- Policy definition:
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'maps' 
  AND (auth.role() = 'authenticated' OR auth.role() = 'anon')
);
```

#### Policy 3: Allow File Deletion
```sql
-- Policy name: Allow file deletion
-- Allowed operations: DELETE
-- Policy definition:
CREATE POLICY "Allow file deletion"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'maps' 
  AND (auth.role() = 'authenticated' OR auth.role() = 'anon')
);
```

### Alternative: Using SQL Editor

You can also run these commands in the Supabase SQL Editor:

```sql
-- Create the bucket (if not created via UI)
INSERT INTO storage.buckets (id, name, public)
VALUES ('maps', 'maps', true);

-- Add policies
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
USING (bucket_id = 'maps');

CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'maps' 
  AND (auth.role() = 'authenticated' OR auth.role() = 'anon')
);

CREATE POLICY "Allow file deletion"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'maps' 
  AND (auth.role() = 'authenticated' OR auth.role() = 'anon')
);
```

## 2. Database Setup

Ensure your `aerial_images` table exists by running the enhanced-schema.sql:

```bash
# Connect to your Supabase database and run:
psql -h your-project.supabase.co -U postgres -d postgres -f database/enhanced-schema.sql
```

Or run the relevant section in Supabase SQL Editor:

```sql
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

ALTER TABLE public.aerial_images ALTER COLUMN uploaded_by DROP NOT NULL;
CREATE INDEX IF NOT EXISTS idx_aerial_images_created_at ON public.aerial_images(created_at);
```

## 3. Using the Feature

### Upload an Aerial Image

1. Open your application
2. Navigate to the **Aerial** tab in the sidebar
3. Fill in the form:
   - **Layer Name**: Give your image a descriptive name (e.g., "Drone Survey 2024")
   - **Image File**: Select your image file (max 5GB)
   - **Georeferencing**: 
     - ✅ Check this if your image is already georeferenced (GeoTIFF with embedded coordinates)
     - ⬜ Leave unchecked for manual georeferencing

### Manual Georeferencing

If your image is not georeferenced, you'll need to provide corner coordinates:

1. Identify the geographic boundaries of your image
2. Enter coordinates in decimal degrees:
   - **North**: Northern latitude (e.g., 6.5)
   - **South**: Southern latitude (e.g., 6.4)
   - **East**: Eastern longitude (e.g., -2.2)
   - **West**: Western longitude (e.g., -2.4)

**Tips for finding coordinates:**
- Use Google Maps: Right-click on a location and copy coordinates
- Use online coordinate tools
- Refer to your survey data or metadata
- The North value must be greater than South
- The East value must be greater than West

### Select as Basemap

1. After upload, click the **Layers** button (layers icon) in the top-right of the map
2. Under **Aerial Images** section, you'll see your uploaded images
3. Click on an image name to set it as the basemap
4. The map will switch to display your aerial image

### Adjust Image Position (Future Enhancement)

Currently, images are positioned using the coordinates provided during upload. A future update will include an interactive georeferencing tool to adjust the position visually.

## 4. Managing Aerial Images

### View Uploaded Images

All uploaded images are listed in the **Aerial** tab under "Uploaded Aerial Images"

### Delete an Image

1. Find the image in the uploaded list
2. Click the trash icon
3. Confirm deletion
4. The image will be removed from both storage and database

### Update Image Bounds

You can update image positioning using the API:

```javascript
const response = await fetch('/api/aerial-images', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: 'image-uuid',
    bounds: {
      north: 6.5,
      south: 6.4,
      east: -2.2,
      west: -2.4
    }
  })
});
```

## 5. Troubleshooting

### Upload Fails with Storage Error

**Problem**: Error uploading file to storage

**Solutions**:
- Verify the `maps` bucket exists
- Check storage policies are configured correctly
- Ensure bucket is set to public
- Verify your Supabase URL and keys in `.env.local`

### Image Not Displaying on Map

**Problem**: Image uploaded but not visible when selected

**Solutions**:
- Check if the image URL is accessible (try opening `file_path` in browser)
- Verify bounds coordinates are correct and reasonable
- Ensure coordinates are in decimal degrees (EPSG:4326)
- Check browser console for errors

### File Size Error

**Problem**: "File size exceeds 5GB limit"

**Solution**: 
- Compress your image using tools like ImageMagick or GDAL
- Split large areas into multiple smaller images
- Use optimized formats (JPEG for photos, PNG for graphics)

### Wrong Position on Map

**Problem**: Image appears in wrong location

**Solutions**:
- Double-check your coordinate values
- Ensure North > South and East > West
- Verify coordinate system (should be lat/lon in degrees)
- Use the PUT endpoint to update bounds without re-uploading

## 6. Best Practices

### Image Preparation

1. **Resolution**: Use appropriate resolution for your zoom levels
   - High-res (0.5m/pixel) for detailed areas
   - Medium-res (1-2m/pixel) for general use
   - Low-res (5m+/pixel) for overview maps

2. **Format**: 
   - JPEG: Best for aerial photos (smaller file size)
   - PNG: Best for graphics with transparency
   - GeoTIFF: Best if already georeferenced

3. **Size Optimization**:
   ```bash
   # Compress JPEG (requires ImageMagick)
   convert input.jpg -quality 85 -sampling-factor 4:2:0 output.jpg
   
   # Convert TIFF to web-friendly format (requires GDAL)
   gdal_translate -of GTiff -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
   ```

### Coordinate Accuracy

- Use at least 4 decimal places for precision (e.g., 6.4611, not 6.5)
- Verify coordinates using a reference map (Google Maps, OpenStreetMap)
- Test with a small sample image first

### Storage Management

- Monitor your storage usage in Supabase dashboard
- Delete unused images regularly
- Consider implementing an admin interface for bulk operations
- Archive old surveys to external storage if needed

## 7. Advanced Usage

### Programmatic Upload

```javascript
const uploadAerialImage = async (file, name, bounds) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('name', name);
  formData.append('bounds', JSON.stringify(bounds));
  formData.append('isGeoreferenced', 'false');

  const response = await fetch('/api/aerial-images', {
    method: 'POST',
    body: formData,
  });

  return await response.json();
};
```

### Fetch All Images

```javascript
const fetchAerialImages = async () => {
  const response = await fetch('/api/aerial-images');
  return await response.json();
};
```

### Delete Image

```javascript
const deleteAerialImage = async (imageId) => {
  const response = await fetch(`/api/aerial-images?id=${imageId}`, {
    method: 'DELETE',
  });
  return await response.json();
};
```

## 8. Handling Large GeoTIFF Files

GeoTIFF files are often too large for web upload. See **AERIAL_IMAGE_COMPRESSION_GUIDE.md** for detailed solutions.

**Quick Solution:**
```bash
# Install GDAL (one-time): https://gdal.org/download.html

# Compress your GeoTIFF (reduces size by 90%+)
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif

# Result: 2GB → 100-200MB (typically)
```

**Alternative - Convert to JPEG:**
```bash
# Convert to JPEG (loses internal georeferencing)
gdal_translate -of JPEG -co QUALITY=85 input.tif output.jpg

# Get coordinates for manual entry
gdalinfo input.tif
```

See compression guide for:
- GDAL installation instructions
- Multiple compression options
- Quality vs size tradeoffs
- Tools without GDAL (QGIS, ImageMagick, online converters)
- Batch processing multiple files

## Support

For issues or questions:
1. Check the troubleshooting section above
2. **For large file issues**: See AERIAL_IMAGE_COMPRESSION_GUIDE.md
3. Review Supabase logs for storage/database errors
4. Check browser console for client-side errors
5. Verify your environment variables are set correctly
