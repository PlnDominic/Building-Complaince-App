# Landing Page Features Checklist

## ✅ What Should Be Visible on Landing Page

Visit: `http://localhost:3000/`

### **Top Header (z-index: 5)**
- [ ] "BC" logo (blue box)
- [ ] "Building Compliance System" title
- [ ] "Bibiani-Anhwiaso-Bekwai Municipal Assembly" subtitle
- [ ] Login button (transparent with white text)
- [ ] Register button (blue background)

### **Map Controls (z-index: 100)**

#### **Top-Right Corner**
- [ ] "Layers" button with dropdown
  - Click to see: Street Map, Satellite, Topographic, Municipal Plan
  - Should change map tiles when you select different layers

#### **Top-Left Corner**
- [ ] Search bar (white box with magnifying glass icon)
  - Type "R-001" or "Kwame" to test
  - Should show search results below
  - Clicking a result should zoom to that parcel

#### **Bottom-Right Corner**
- [ ] "Hide Labels" / "Show Labels" button
  - Click to toggle plot number labels on/off
  - Should immediately hide/show "Plot R-001", etc.

#### **Bottom-Left Corner**
- [ ] Legend box showing:
  - 🟢 Green = Residential
  - 🟡 Yellow = Commercial
  - 🔴 Red = Industrial
  - 🟣 Purple = Mixed Use
  - 🔴 Red (darker) = Buildings

### **Map Features (Base Layer)**
- [ ] 5 color-coded parcels visible
  - Plot R-001 (Green - Residential)
  - Plot C-045 (Yellow - Commercial)
  - Plot R-023 (Green - Residential)
  - Plot I-012 (Red - Industrial)
  - Plot M-008 (Purple - Mixed Use)
- [ ] Plot number labels on each parcel
- [ ] 2 red building footprints inside some parcels
- [ ] Click any parcel to see attribute panel (right side)

### **Bottom Info Banner (z-index: 15)**
- [ ] White card at bottom center
- [ ] Title: "Interactive GIS Mapping & Building Compliance"
- [ ] Instructions text
- [ ] 4 feature badges with colored backgrounds

## 🐛 If Features Are Not Showing

### Check Browser Console (F12)
```
Look for errors like:
- "Cannot read property..." 
- "Module not found..."
- "Failed to load..."
```

### Clear Cache
```bash
# Hard refresh
Windows: Ctrl + Shift + R
Mac: Cmd + Shift + R
```

### Restart Dev Server
```bash
# Stop the server (Ctrl+C)
npm run dev
```

### Check Network Tab
- Open DevTools (F12)
- Go to Network tab
- Reload page
- Look for failed requests (red text)

### Verify Map Loads
- You should see OpenStreetMap tiles loading
- Map should be centered on Ghana (Bibiani area)
- Zoom level should show the demo parcels clearly

## 🎯 Test All Features

### 1. Layer Switching
- Click "Layers" button (top-right)
- Select "Satellite"
- Map should switch to satellite imagery
- Try other layers

### 2. Search Functionality
- Click search bar (top-left)
- Type "R-001"
- Should see "Plot R-001 - Kwame Mensah"
- Click the result
- Map should zoom to that parcel
- Red marker should appear for 3 seconds

### 3. Parcel Selection
- Click any green, yellow, red, or purple parcel
- Parcel should highlight in orange
- Attribute panel should slide in from right
- Panel should show:
  - Plot number
  - Owner name
  - Area in m² and acres
  - Zone type
  - Export buttons (CSV, Excel, PDF)

### 4. Label Toggle
- Click "Hide Labels" (bottom-right)
- Plot numbers should disappear
- Click "Show Labels"
- Plot numbers should reappear

### 5. Export Data
- Click a parcel to open attribute panel
- Click "Export CSV"
- A CSV file should download
- Try "Export Excel" and "Export PDF"

## 📊 Expected Layout

```
┌─────────────────────────────────────────────────────┐
│  [BC] Building Compliance    [Login] [Register]    │ ← Header (z:5)
├─────────────────────────────────────────────────────┤
│ [Search......]                      [Layers ▼]     │ ← Controls (z:100)
│                                                      │
│              🗺️ MAP WITH PARCELS                    │
│           (5 colored parcels visible)               │
│                                                      │
│ [Legend]                      [Hide Labels]         │ ← Controls (z:100)
├─────────────────────────────────────────────────────┤
│      🗺️ Interactive GIS Mapping...                 │ ← Info (z:15)
└─────────────────────────────────────────────────────┘
```

## ✨ Success Criteria

All features are working correctly if:
1. ✅ You can see 5 colored parcels on the map
2. ✅ Layer switcher changes the map background
3. ✅ Search finds parcels and zooms to them
4. ✅ Clicking parcels opens the attribute panel
5. ✅ Labels toggle on/off
6. ✅ Legend shows all zone colors
7. ✅ Export buttons download files

## 🆘 Still Not Working?

### Check Z-Index Values
All controls now use:
- Header: `z-[5]`
- Map Controls: `z-[100]`
- Info Banner: `z-[15]`
- Attribute Panel: `z-[200]`

### Verify Components Load
Check console for:
```
"Loading map..."  ← Should appear briefly
Then map should load
```

### Check Parcels Array
In browser console, type:
```javascript
console.log('Demo parcels loaded');
```

### Try Demo Page Instead
If landing page has issues, try:
```
http://localhost:3000/dashboard/map/demo
```
This page has the same features but different layout.

## 📞 Need Help?
1. Check browser console for errors
2. Clear browser cache
3. Restart dev server
4. Try in incognito/private window
5. Check if port 3000 is accessible
