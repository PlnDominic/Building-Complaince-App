# Troubleshooting Guide - Enhanced Map Features

## Map Not Showing Parcels

### Problem: The enhanced map loads but no parcels are visible

**Solutions:**

1. **Check if you have data in the database:**
   ```sql
   SELECT COUNT(*) FROM parcels;
   ```

2. **Use the demo page with sample data:**
   - Navigate to: `http://localhost:3000/dashboard/map/demo`
   - This page has hardcoded demo parcels and doesn't require database data

3. **Insert sample data:**
   ```bash
   # Run the sample data SQL script in Supabase SQL Editor
   # Copy contents from: database/sample-parcels.sql
   ```

4. **Verify parcel geometry format:**
   - Parcels must have a `geom` field in GeoJSON format
   - Example:
   ```json
   {
     "type": "Polygon",
     "coordinates": [[[-2.25, 6.72], [-2.249, 6.72], [-2.249, 6.719], [-2.25, 6.719], [-2.25, 6.72]]]
   }
   ```

## Search Not Working

### Problem: Search bar doesn't return results

**Solutions:**

1. **Apply the enhanced database schema:**
   ```bash
   # In Supabase SQL Editor, run:
   # database/enhanced-schema.sql
   ```

2. **Verify search function exists:**
   ```sql
   SELECT * FROM search_parcels('test');
   ```

3. **Check parcel data has searchable fields:**
   ```sql
   SELECT plot_number, owner_name, zone_type FROM parcels LIMIT 5;
   ```

4. **Use the fallback search:**
   - The search API automatically falls back to simple LIKE queries if the advanced search function fails

## Layer Switching Not Working

### Problem: Clicking layer buttons doesn't change the map

**Solutions:**

1. **Check browser console for errors:**
   - Open DevTools (F12)
   - Look for JavaScript errors

2. **Verify map instance is created:**
   - The `MapLayerControl` component needs the map instance to be passed
   - Check that `map` prop is not null

3. **Clear browser cache:**
   ```bash
   # Hard refresh
   Ctrl + Shift + R (Windows/Linux)
   Cmd + Shift + R (Mac)
   ```

## Export Features Not Working

### Problem: CSV/Excel/PDF export buttons don't work

**Solutions:**

1. **Install required dependencies:**
   ```bash
   npm install xlsx papaparse
   ```

2. **Check browser console for errors:**
   - XLSX library might not be loaded
   - Check import statement in AttributePanel.tsx

3. **Verify parcel has data to export:**
   - Click a parcel first
   - Ensure the AttributePanel is showing data

## Notifications Not Sending

### Problem: SMS/WhatsApp/Email notifications fail

**Solutions:**

1. **Check Twilio credentials:**
   ```env
   TWILIO_ACCOUNT_SID=your_sid_here
   TWILIO_AUTH_TOKEN=your_token_here
   TWILIO_PHONE_NUMBER=+1234567890
   TWILIO_WHATSAPP_NUMBER=+1234567890
   ```

2. **Verify environment variables are loaded:**
   ```javascript
   console.log(process.env.TWILIO_ACCOUNT_SID);
   ```

3. **Test with a simple SMS:**
   ```typescript
   import { sendSMS } from '@/lib/notifications';
   await sendSMS('+233200000000', 'Test message');
   ```

4. **Check Twilio console for errors:**
   - Login to Twilio dashboard
   - Check error logs

## Map Controls Not Visible

### Problem: Layer control, search bar, or legend not appearing

**Solutions:**

1. **Check z-index conflicts:**
   - Map controls use `z-10` and `z-20`
   - Ensure no other elements have higher z-index

2. **Verify component imports:**
   ```tsx
   import MapLayerControl from '@/components/MapLayerControl';
   import MapSearch from '@/components/MapSearch';
   import AttributePanel from '@/components/AttributePanel';
   ```

3. **Check if EnhancedMap is properly imported:**
   ```tsx
   const EnhancedMap = dynamic(() => import('@/components/EnhancedMap'), {
     ssr: false
   });
   ```

## Performance Issues

### Problem: Map is slow or laggy

**Solutions:**

1. **Limit number of parcels loaded:**
   ```typescript
   const { data } = await supabase
     .from('parcels')
     .select('*')
     .limit(100); // Limit to 100 parcels
   ```

2. **Use pagination:**
   ```typescript
   .range(0, 49) // Load first 50
   ```

3. **Disable labels for large datasets:**
   - Click the "Hide Labels" button in bottom-right

4. **Simplify geometries:**
   - Use PostGIS `ST_Simplify()` for complex polygons

## Database Connection Errors

### Problem: "Unauthorized" or connection errors

**Solutions:**

1. **Check Supabase configuration:**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   ```

2. **Verify Row Level Security (RLS) policies:**
   ```sql
   -- Check if RLS is blocking access
   SELECT * FROM parcels; -- Should return data
   ```

3. **Create RLS policies for testing:**
   ```sql
   -- Allow read access for authenticated users
   CREATE POLICY "Allow read access" ON parcels
     FOR SELECT
     USING (auth.role() = 'authenticated');
   ```

## Quick Test Checklist

✅ Check `/dashboard/map/demo` - Should always work (uses hardcoded data)
✅ Check browser console for errors
✅ Verify environment variables are set
✅ Confirm database schema is applied
✅ Test with sample data from `database/sample-parcels.sql`
✅ Clear browser cache and restart dev server

## Getting Help

If none of these solutions work:

1. Check the browser console (F12) for specific error messages
2. Verify all dependencies are installed: `npm install`
3. Restart the development server: `npm run dev`
4. Review [MAPPING_FEATURES.md](./MAPPING_FEATURES.md) for complete documentation
5. Check [QUICK_START.md](./QUICK_START.md) for setup instructions

## Common Error Messages

### "Cannot read property 'getLayers' of null"
**Solution:** Map instance not created yet. Use `useEffect` and check if map exists before operations.

### "ST_GeomFromGeoJSON does not exist"
**Solution:** PostGIS extension not enabled. Run: `CREATE EXTENSION IF NOT EXISTS postgis;`

### "search_parcels function does not exist"
**Solution:** Run the enhanced-schema.sql file to create the function.

### "Module not found: Can't resolve 'xlsx'"
**Solution:** Install dependencies: `npm install xlsx papaparse`

### "Unauthorized" on API calls
**Solution:** Check authentication and RLS policies in Supabase.
