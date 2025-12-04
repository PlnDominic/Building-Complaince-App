# Aerial Image Compression Guide for Web Display

## Problem
GeoTIFF files are often too large (hundreds of MB to several GB) to upload and display efficiently in web browsers.

## Solutions

This guide provides multiple approaches to compress and optimize aerial images for web display while maintaining quality and georeferencing.

---

## Solution 1: Convert GeoTIFF to Compressed JPEG (Recommended)

Convert your GeoTIFF to a regular JPEG with compression, then manually georeference it in the app.

### Using GDAL (Best Quality)

**Install GDAL:**
```bash
# Windows (using OSGeo4W or conda)
conda install -c conda-forge gdal

# Or download from: https://gdal.org/download.html
```

**Convert to JPEG:**
```bash
gdal_translate -of JPEG -co QUALITY=85 input.tif output.jpg
```

**Parameters:**
- `-of JPEG` - Output format
- `-co QUALITY=85` - JPEG quality (75-95 recommended, 85 is good balance)
- Lower quality = smaller file, less detail
- Higher quality = larger file, more detail

**Get corner coordinates:**
```bash
gdalinfo input.tif
```

Look for "Corner Coordinates" section - use these values when uploading.

### Using Online Tools

1. **GDAL Online**: https://gdal.org/programs/gdal_translate.html
2. **GeoTIFF.io**: https://geotiff.io/ (view and extract coordinates)
3. **MyGeodata Converter**: https://mygeodata.cloud/converter/

---

## Solution 2: Compress GeoTIFF with JPEG Compression

Keep the GeoTIFF format but compress it internally.

```bash
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR input.tif output_compressed.tif
```

**This creates a "cloud-optimized" GeoTIFF that's much smaller:**
- Original: 500 MB → Compressed: 50-100 MB (typically 5-10x smaller)

**Options:**
- `COMPRESS=JPEG` - Use JPEG compression (best for photos)
- `COMPRESS=LZW` - Use LZW compression (lossless, good for maps with text)
- `COMPRESS=DEFLATE` - Use ZIP compression (lossless)
- `JPEG_QUALITY=85` - Compression quality (50-100)

**Comparison:**
```bash
# Highest quality, largest file
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=95 input.tif output_high.tif

# Balanced (recommended)
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output_medium.tif

# Smaller file, lower quality
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=75 input.tif output_small.tif
```

---

## Solution 3: Resize/Downsample the Image

Reduce the resolution for web display.

```bash
# Reduce to 50% size
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif

# Or specify pixel dimensions
gdal_translate -outsize 4000 3000 -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
```

**When to use:**
- Image is much higher resolution than needed for web display
- Example: 20,000 x 15,000 pixels → 4,000 x 3,000 pixels
- Typical web maps don't need more than 4000-8000 pixels wide

---

## Solution 4: Create Web Tiles (Advanced)

Convert your image to map tiles (like Google Maps) for the best performance.

```bash
gdal2tiles.py -z 10-18 -w all input.tif output_tiles/
```

**This creates a folder structure:**
```
output_tiles/
├── 10/
│   ├── 512/
│   │   ├── 256.png
│   │   └── 257.png
├── 11/
└── ...
```

**Note:** This requires implementing an XYZ tile layer in the app (more complex).

---

## Solution 5: Cloud-Optimized GeoTIFF (COG)

Create a GeoTIFF optimized for streaming and cloud storage.

```bash
gdal_translate -of COG -co COMPRESS=JPEG -co QUALITY=85 input.tif output_cog.tif
```

**Benefits:**
- Tiled internally for efficient loading
- Can load only visible portions
- Works with existing upload system

---

## Practical Workflow

### Recommended Process:

**Step 1: Check your image size**
```bash
# Windows
dir input.tif

# Get image info
gdalinfo input.tif
```

**Step 2: Choose compression based on file size**

| Original Size | Recommended Action |
|--------------|-------------------|
| < 50 MB | Upload as-is or light compression |
| 50-200 MB | Compress with JPEG quality 85 |
| 200-500 MB | Compress + resize to 50-75% |
| 500 MB - 2 GB | Compress + resize to 25-50% |
| > 2 GB | Resize to max 4000-6000 pixels wide |

**Step 3: Apply compression**
```bash
# For large files (>500MB)
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR input.tif output.tif

# For medium files (50-500MB)
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR input.tif output.tif
```

**Step 4: Extract coordinates (if converting to JPEG/PNG)**
```bash
gdalinfo output.tif
```

Look for:
```
Corner Coordinates:
Upper Left  (  -2.4000000,   6.5000000)
Lower Right (  -2.2000000,   6.4000000)
```

Use these values:
- West = -2.4000000
- North = 6.5000000  
- East = -2.2000000
- South = 6.4000000

---

## Without GDAL - Alternative Tools

### 1. QGIS (Free Desktop Software)

**Download:** https://qgis.org/download/

**Steps:**
1. Open QGIS
2. Layer → Add Layer → Add Raster Layer
3. Select your GeoTIFF
4. Right-click layer → Export → Save As
5. Format: GeoTIFF or JPEG
6. Click ⚙️ (Profile) → Set compression options
7. Resolution: Set custom resolution (pixels or percentage)
8. Save

**Get coordinates:**
- Right-click layer → Properties → Information
- Copy corner coordinates

### 2. ImageMagick (Simple Resize)

**Install:** https://imagemagick.org/script/download.php

**Resize and compress:**
```bash
# Convert to JPEG with 85% quality at 50% size
magick convert input.tif -resize 50% -quality 85 output.jpg
```

**Note:** This loses georeferencing - you'll need to manually enter coordinates.

### 3. Online Converters

**JPEG Compression:**
- https://www.online-convert.com/ - Convert and compress
- https://www.iloveimg.com/compress-image/compress-tiff - TIFF compression
- https://tinypng.com/ - PNG compression

**After conversion:** Upload as non-georeferenced and enter coordinates manually.

---

## Real-World Examples

### Example 1: Drone Survey (2 GB GeoTIFF)

**Problem:** 2 GB file, too large to upload

**Solution:**
```bash
# Resize to 40% and compress
gdal_translate -outsize 40% 40% -co COMPRESS=JPEG -co JPEG_QUALITY=85 drone_survey.tif drone_survey_web.tif

# Result: 2 GB → ~80 MB
```

### Example 2: Satellite Imagery (500 MB)

**Problem:** 500 MB, slow to load

**Solution:**
```bash
# Just compress, keep full resolution
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 satellite.tif satellite_compressed.tif

# Result: 500 MB → ~60 MB
```

### Example 3: Historical Map Scan (300 MB TIFF)

**Problem:** Not georeferenced, large file

**Solution:**
```bash
# Convert to JPEG
gdal_translate -of JPEG -co QUALITY=90 historical_map.tif historical_map.jpg

# Result: 300 MB → ~15 MB
# Then upload and manually georeference in the app
```

---

## Quality Comparison

### JPEG Quality Settings:

| Quality | File Size | Use Case |
|---------|-----------|----------|
| 95-100 | Largest | Archival, print, minimal compression |
| 85-94 | Medium | **Web display (recommended)** |
| 75-84 | Smaller | Overview maps, less detail needed |
| 60-74 | Small | Thumbnails, previews |
| < 60 | Tiny | Not recommended (visible artifacts) |

### Recommended: Quality 85
- Good balance between size and quality
- Minimal visible compression artifacts
- Suitable for most web mapping applications
- Typically reduces file size by 80-95%

---

## Testing Your Compressed Image

**Before uploading, verify quality:**

1. **Open in QGIS or image viewer**
   - Check if details are still visible
   - Zoom in to check text/features

2. **Check file size**
   ```bash
   # Windows
   dir output.tif
   
   # Should be < 100 MB ideally
   ```

3. **Verify georeferencing (if GeoTIFF)**
   ```bash
   gdalinfo output.tif
   # Check "Corner Coordinates" are present
   ```

---

## Batch Processing

**Process multiple files at once:**

### Windows (PowerShell)
```powershell
# Compress all TIF files in folder
Get-ChildItem *.tif | ForEach-Object {
    $output = $_.BaseName + "_compressed.tif"
    gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 $_.Name $output
}
```

### Linux/Mac (Bash)
```bash
# Compress all TIF files
for file in *.tif; do
    gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 "$file" "${file%.tif}_compressed.tif"
done
```

---

## Quick Reference Commands

### Most Common Use Cases:

**1. Compress existing GeoTIFF (keep georeferencing):**
```bash
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
```

**2. Compress and resize to 50%:**
```bash
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
```

**3. Convert to JPEG (lose georeferencing):**
```bash
gdal_translate -of JPEG -co QUALITY=85 input.tif output.jpg
gdalinfo input.tif  # Get coordinates for manual entry
```

**4. Maximum compression (small file):**
```bash
gdal_translate -outsize 30% 30% -co COMPRESS=JPEG -co JPEG_QUALITY=75 input.tif output.tif
```

**5. Get coordinates from GeoTIFF:**
```bash
gdalinfo input.tif | grep -A 5 "Corner Coordinates"
```

---

## Troubleshooting

### "GDAL not found" error
**Solution:** Install GDAL (see installation section above)

### Output file still too large
**Solution:** Reduce quality or size more:
```bash
gdal_translate -outsize 30% 30% -co COMPRESS=JPEG -co JPEG_QUALITY=75 input.tif output.tif
```

### Image looks blurry after compression
**Solution:** Increase quality:
```bash
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=90 input.tif output.tif
```

### Lost georeferencing after compression
**Solution:** Use GeoTIFF output format, not JPEG/PNG:
```bash
gdal_translate -of GTiff -co COMPRESS=JPEG input.tif output.tif
```

---

## Recommended Settings for Your App

Based on your 5GB upload limit:

| Image Type | Recommended Process | Expected Output |
|-----------|-------------------|-----------------|
| Drone Survey | Compress JPEG 85, resize 50% | 50-150 MB |
| Satellite | Compress JPEG 85 | 100-300 MB |
| Aerial Photo | Compress JPEG 85, resize 75% | 30-100 MB |
| Historical Map | Convert to JPEG 90 | 10-50 MB |

**Target file size:** < 200 MB for best performance

---

## Summary

**Best Practice Workflow:**
1. ✅ Install GDAL (one-time setup)
2. ✅ Compress with JPEG quality 85
3. ✅ Resize if > 500 MB (to 30-50% of original)
4. ✅ Verify quality by opening compressed file
5. ✅ Upload to your app
6. ✅ If converted to JPEG/PNG, manually enter coordinates

**Simple Command (covers 90% of cases):**
```bash
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR input.tif output.tif
```

This typically reduces file size by 90-95% while maintaining good visual quality!
