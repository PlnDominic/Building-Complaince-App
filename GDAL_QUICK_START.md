# GDAL Quick Start Guide for Windows

## Step 1: Install GDAL on Windows

### Option A: OSGeo4W Installer (Recommended - Easiest)

1. **Download OSGeo4W Installer:**
   - Go to: https://trac.osgeo.org/osgeo4w/
   - Click "OSGeo4W network installer" 
   - Download: https://download.osgeo.org/osgeo4w/v2/osgeo4w-setup.exe

2. **Run the installer:**
   - Double-click `osgeo4w-setup.exe`
   - Choose **Express Install**
   - Select **GDAL** from the list
   - Click Next and follow the prompts
   - Default installation path: `C:\OSGeo4W64\`

3. **Verify installation:**
   - Open **OSGeo4W Shell** (search in Start Menu)
   - Type: `gdalinfo --version`
   - Should show: `GDAL 3.x.x, released...`

### Option B: Conda (If you have Anaconda/Miniconda)

```bash
# Open Anaconda Prompt or PowerShell
conda install -c conda-forge gdal

# Verify
gdalinfo --version
```

### Option C: Standalone Binary

1. Download from: https://gisinternals.com/release.php
2. Choose: GDAL 3.x.x (latest stable)
3. Download the installer for your Windows version
4. Install to default location
5. Add to PATH manually

---

## Step 2: Verify GDAL Works

### Using OSGeo4W Shell:
```bash
# Open OSGeo4W Shell (not regular Command Prompt!)
gdalinfo --version

# Should output something like:
# GDAL 3.8.0, released 2023/11/13
```

### Check Available Formats:
```bash
gdalinfo --formats

# Should list many formats including:
# GTiff -raster- (rw+vs): GeoTIFF
# JPEG -raster- (rw): JPEG JFIF
```

---

## Step 3: Basic GDAL Commands for Your Images

### Command 1: Get Information About Your GeoTIFF

```bash
# Navigate to your image folder
cd "C:\Users\hp\Desktop\My Images"

# Get image info
gdalinfo your_image.tif
```

**This shows:**
- Image size (width x height)
- Coordinate system
- Corner coordinates (what you need for upload!)
- File size
- Bands/channels

**Example output:**
```
Driver: GTiff/GeoTIFF
Files: aerial_survey.tif
Size is 8000, 6000
Coordinate System is:
GEOGCS["WGS 84",...]
Corner Coordinates:
Upper Left  (  -2.4000000,   6.5000000) (  2d24' 0.00"W, 6d30' 0.00"N)
Lower Left  (  -2.4000000,   6.4000000) (  2d24' 0.00"W, 6d24' 0.00"N)
Upper Right (  -2.2000000,   6.5000000) (  2d12' 0.00"W, 6d30' 0.00"N)
Lower Right (  -2.2000000,   6.4000000) (  2d12' 0.00"W, 6d24' 0.00"N)
```

**Extract coordinates:**
- **West** = -2.4000000 (Upper Left, first number)
- **North** = 6.5000000 (Upper Left, second number)
- **East** = -2.2000000 (Upper Right, first number)
- **South** = 6.4000000 (Lower Right, second number)

---

### Command 2: Compress GeoTIFF (Most Common)

**For large files (> 500 MB) - Resize and compress:**
```bash
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR input.tif output_compressed.tif
```

**For medium files (100-500 MB) - Just compress:**
```bash
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR input.tif output_compressed.tif
```

**Explanation:**
- `-outsize 50% 50%` = Reduce to 50% width and height (4x smaller in pixels)
- `-co COMPRESS=JPEG` = Use JPEG compression inside the TIFF
- `-co JPEG_QUALITY=85` = Quality level (75-95 recommended)
- `-co PHOTOMETRIC=YCBCR` = Color space optimization
- `input.tif` = Your original file
- `output_compressed.tif` = New compressed file

---

### Command 3: Convert to JPEG (Simple, Smaller)

**If you don't mind manually entering coordinates:**
```bash
# Convert to JPEG
gdal_translate -of JPEG -co QUALITY=85 input.tif output.jpg

# Get coordinates for later
gdalinfo input.tif
```

**Result:** Much smaller file, but you'll need to manually georeference when uploading.

---

### Command 4: Check File Size Before/After

**Windows PowerShell:**
```powershell
# In PowerShell or File Explorer
Get-Item input.tif | Select-Object Name, Length
Get-Item output_compressed.tif | Select-Object Name, Length
```

**OSGeo4W Shell (or regular Command Prompt):**
```bash
dir input.tif
dir output_compressed.tif
```

---

## Step 4: Practical Example - Complete Workflow

### Scenario: You have a 2GB drone survey GeoTIFF

**Step 1: Navigate to your folder**
```bash
cd "C:\Users\hp\Desktop\Drone Surveys"
```

**Step 2: Check the original file**
```bash
gdalinfo drone_survey_2024.tif
```

**Step 3: Compress it (resize to 50%, quality 85)**
```bash
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR drone_survey_2024.tif drone_survey_2024_web.tif
```

**Step 4: Verify the new file**
```bash
gdalinfo drone_survey_2024_web.tif

# Check file size
dir drone_survey_2024*.tif
```

**Expected Result:**
- Original: 2,000 MB
- Compressed: 100-200 MB
- Quality: Still very good for web display

**Step 5: Upload to your app**
- Open your BC App
- Go to Aerial tab
- Upload `drone_survey_2024_web.tif`
- The georeferencing is preserved!

---

## Step 5: Quality Comparison - Try Different Settings

**Test different quality levels to find your preference:**

```bash
# High quality (larger file)
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=90 input.tif output_q90.tif

# Balanced (recommended)
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output_q85.tif

# Smaller file
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=75 input.tif output_q75.tif

# Check sizes
dir output_q*.tif
```

**Open each in an image viewer or QGIS to compare quality.**

---

## Step 6: Batch Processing Multiple Files

**If you have many GeoTIFF files to compress:**

### PowerShell Script:
```powershell
# Navigate to folder with your TIF files
cd "C:\Users\hp\Desktop\Aerial Images"

# Process all .tif files
Get-ChildItem *.tif | ForEach-Object {
    $inputFile = $_.Name
    $outputFile = $_.BaseName + "_compressed.tif"
    
    Write-Host "Compressing $inputFile..."
    
    gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR $inputFile $outputFile
    
    Write-Host "Done: $outputFile"
}

Write-Host "All files compressed!"
```

**Save as:** `compress_all.ps1`

**Run:**
```powershell
powershell -ExecutionPolicy Bypass -File compress_all.ps1
```

---

## Common Commands Reference

### Get Image Info
```bash
gdalinfo image.tif
```

### Compress (Keep Size)
```bash
gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
```

### Compress + Resize 50%
```bash
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
```

### Compress + Resize 30%
```bash
gdal_translate -outsize 30% 30% -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
```

### Convert to JPEG
```bash
gdal_translate -of JPEG -co QUALITY=85 input.tif output.jpg
```

### Get Only Coordinates
```bash
gdalinfo input.tif | findstr "Corner"
```

### Check GDAL Version
```bash
gdalinfo --version
```

---

## Troubleshooting

### "gdalinfo is not recognized..."

**Problem:** GDAL not in PATH

**Solutions:**

1. **Use OSGeo4W Shell instead of Command Prompt**
   - Search "OSGeo4W Shell" in Start Menu
   - Run commands there

2. **Or add to PATH manually:**
   - Press Win + X → System
   - Advanced system settings
   - Environment Variables
   - Edit PATH variable
   - Add: `C:\OSGeo4W64\bin`
   - Restart Command Prompt

### "Permission denied" error

**Problem:** File is open or locked

**Solution:**
- Close any programs viewing the file (QGIS, image viewers)
- Make sure input and output names are different

### Output file too large still

**Try more aggressive compression:**
```bash
# Smaller resize percentage
gdal_translate -outsize 30% 30% -co COMPRESS=JPEG -co JPEG_QUALITY=75 input.tif output.tif
```

### Output looks blurry

**Increase quality:**
```bash
gdal_translate -outsize 75% 75% -co COMPRESS=JPEG -co JPEG_QUALITY=90 input.tif output.tif
```

### Lost georeferencing

**Make sure you're using GTiff output:**
```bash
# Correct (keeps georeferencing)
gdal_translate -of GTiff -co COMPRESS=JPEG input.tif output.tif

# Wrong (loses georeferencing)
gdal_translate -of JPEG input.tif output.jpg
```

---

## Quick Decision Guide

**How much to compress?**

| Original Size | Command to Use |
|--------------|----------------|
| < 100 MB | `gdal_translate -co COMPRESS=JPEG -co JPEG_QUALITY=85 in.tif out.tif` |
| 100-500 MB | `gdal_translate -outsize 75% 75% -co COMPRESS=JPEG -co JPEG_QUALITY=85 in.tif out.tif` |
| 500 MB - 1 GB | `gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 in.tif out.tif` |
| 1-2 GB | `gdal_translate -outsize 40% 40% -co COMPRESS=JPEG -co JPEG_QUALITY=85 in.tif out.tif` |
| 2-5 GB | `gdal_translate -outsize 30% 30% -co COMPRESS=JPEG -co JPEG_QUALITY=80 in.tif out.tif` |
| > 5 GB | `gdal_translate -outsize 25% 25% -co COMPRESS=JPEG -co JPEG_QUALITY=75 in.tif out.tif` |

**Target:** < 200 MB for best web performance

---

## Example: Real File Compression

### Before:
```
drone_survey_2024.tif
Size: 2,147,483,648 bytes (2.0 GB)
Dimensions: 20,000 x 15,000 pixels
```

### After Compression (50%, Quality 85):
```bash
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 -co PHOTOMETRIC=YCBCR drone_survey_2024.tif drone_survey_2024_web.tif
```

### Result:
```
drone_survey_2024_web.tif
Size: 157,286,400 bytes (150 MB)
Dimensions: 10,000 x 7,500 pixels
Reduction: 93% smaller
Quality: Excellent for web display
```

---

## Next Steps

1. ✅ Install GDAL (OSGeo4W recommended)
2. ✅ Test with `gdalinfo --version`
3. ✅ Navigate to your image folder
4. ✅ Run `gdalinfo` on one image to check size
5. ✅ Compress using recommended command
6. ✅ Compare file sizes
7. ✅ Open compressed file to verify quality
8. ✅ Upload to your BC App!

---

## Need Help?

**Check your compression worked:**
```bash
# Original size
dir original.tif

# Compressed size
dir compressed.tif

# Verify georeferencing preserved
gdalinfo compressed.tif
```

**Open compressed file to check quality:**
- Use Windows Photo Viewer
- Or download QGIS: https://qgis.org/download/
- Open the compressed file and zoom in to check details

---

## Useful Links

- **GDAL Documentation:** https://gdal.org/programs/gdal_translate.html
- **OSGeo4W Installer:** https://trac.osgeo.org/osgeo4w/
- **QGIS (view results):** https://qgis.org/download/
- **GDAL Formats:** https://gdal.org/drivers/raster/index.html

**Start with the simplest command and adjust from there!**

```bash
gdal_translate -outsize 50% 50% -co COMPRESS=JPEG -co JPEG_QUALITY=85 input.tif output.tif
```

This covers 90% of use cases! 🚀
