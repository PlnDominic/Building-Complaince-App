# Shapefile Upload Feature Guide

## Overview

The Shapefile Upload feature allows users to upload ESRI Shapefiles and automatically convert them to GeoJSON format for display on the map canvas. This feature is essential for importing spatial data from various GIS sources into the Building Compliance application.

## Features

- ✅ **Drag & Drop Interface**: Intuitive drag-and-drop file upload
- ✅ **Automatic Conversion**: Converts shapefiles to GeoJSON automatically
- ✅ **Visual Feedback**: Real-time loading indicators and error messages
- ✅ **Auto-Zoom**: Automatically zooms to the extent of uploaded features
- ✅ **Layer Management**: Easy removal and replacement of uploaded layers
- ✅ **Feature Count Display**: Shows the number of features loaded
- ✅ **Validation**: Validates file format and content before processing

## Supported File Formats

### Primary Format
- **ZIP files** containing shapefile components:
  - `.shp` (required) - Shape format; the feature geometry
  - `.shx` (required) - Shape index format; positional index
  - `.dbf` (required) - Attribute format; columnar attributes for each shape
  - `.prj` (optional) - Projection format; coordinate system and projection information

### Alternative Format
- **Single .shp files** (limited functionality without other components)

## Installation

The feature uses the `shpjs` library for shapefile parsing. It's already installed in the project:

```bash
npm install shpjs
npm install --save-dev @types/shpjs
```

## Components

### 1. ShapefileUpload Component

**Location**: `components/ShapefileUpload.tsx`

**Props**:
```typescript
interface ShapefileUploadProps {
  onGeoJSONLoaded: (geojson: any, fileName: string) => void;
  onError?: (error: string) => void;
}
```

**Usage**:
```tsx
import ShapefileUpload from '@/components/ShapefileUpload';

<ShapefileUpload 
  onGeoJSONLoaded={(geojson, fileName) => {
    console.log('Loaded:', fileName, geojson);
  }}
  onError={(error) => {
    console.error('Upload error:', error);
  }}
/>
```

### 2. MapWithShapefileUpload Component

**Location**: `components/MapWithShapefileUpload.tsx`

**Props**:
```typescript
interface MapWithShapefileUploadProps {
  height?: string;
  initialCenter?: [number, number];
  initialZoom?: number;
}
```

**Usage**:
```tsx
import MapWithShapefileUpload from '@/components/MapWithShapefileUpload';

<MapWithShapefileUpload 
  height="600px"
  initialCenter={[-1.5, 6.2]} // Bibiani, Ghana
  initialZoom={13}
/>
```

## Demo Page

A complete demo page is available at `/shapefile-demo` that showcases:
- Upload interface
- Map visualization
- Interactive toolbar
- Layer management
- Usage instructions

**Location**: `app/shapefile-demo/page.tsx`

## How It Works

### Upload Process

1. **File Selection**: User selects or drags a ZIP file containing shapefile components
2. **Validation**: System validates file extension (.zip or .shp)
3. **Parsing**: `shpjs` library parses the shapefile and converts to GeoJSON
4. **Projection**: Features are reprojected to Web Mercator (EPSG:3857) for map display
5. **Rendering**: GeoJSON features are rendered as a vector layer on the map
6. **Auto-Zoom**: Map automatically zooms to fit all uploaded features

### Technical Flow

```
User Upload → File Validation → ArrayBuffer Conversion
    ↓
shpjs Parser → GeoJSON Output → Feature Validation
    ↓
OpenLayers VectorSource → VectorLayer Creation → Map Display
    ↓
Extent Calculation → Auto-Zoom → Success Feedback
```

## Code Examples

### Basic Integration

```tsx
'use client';

import { useState } from 'react';
import ShapefileUpload from '@/components/ShapefileUpload';

export default function MyComponent() {
  const [geojson, setGeojson] = useState(null);

  const handleGeoJSONLoaded = (data: any, fileName: string) => {
    setGeojson(data);
    console.log(`Loaded ${fileName} with ${data.features.length} features`);
  };

  return (
    <div>
      <ShapefileUpload onGeoJSONLoaded={handleGeoJSONLoaded} />
      {geojson && (
        <div>
          <h3>Loaded Features: {geojson.features.length}</h3>
          <pre>{JSON.stringify(geojson, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
```

### Advanced Integration with Custom Styling

```tsx
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import { Style, Fill, Stroke } from 'ol/style';

const handleGeoJSONLoaded = (geojson: any, fileName: string) => {
  const vectorSource = new VectorSource({
    features: new GeoJSON().readFeatures(geojson, {
      featureProjection: 'EPSG:3857',
    }),
  });

  const vectorLayer = new VectorLayer({
    source: vectorSource,
    style: new Style({
      fill: new Fill({
        color: 'rgba(255, 0, 0, 0.2)', // Custom red fill
      }),
      stroke: new Stroke({
        color: '#ff0000',
        width: 3,
      }),
    }),
  });

  map.addLayer(vectorLayer);
};
```

## Error Handling

The component handles various error scenarios:

### Common Errors

1. **Invalid File Format**
   - Error: "Please upload a .zip file containing shapefile components or a .shp file"
   - Solution: Ensure file has .zip or .shp extension

2. **Empty Shapefile**
   - Error: "Shapefile contains no features"
   - Solution: Verify shapefile contains valid geometry

3. **Parsing Error**
   - Error: "Failed to parse shapefile"
   - Solution: Ensure all required components (.shp, .shx, .dbf) are in the ZIP

4. **Invalid GeoJSON**
   - Error: "Invalid or empty shapefile"
   - Solution: Check shapefile integrity and format

## Best Practices

### File Preparation

1. **Coordinate System**: Use WGS84 (EPSG:4326) or Web Mercator (EPSG:3857) for best results
2. **File Size**: Keep shapefiles under 50MB for optimal performance
3. **Compression**: Always ZIP all shapefile components together
4. **Naming**: Use consistent naming for all shapefile components

### Performance Optimization

1. **Simplify Geometry**: Use tools like QGIS to simplify complex geometries
2. **Reduce Features**: Split large datasets into smaller chunks
3. **Remove Unnecessary Attributes**: Keep only essential attribute fields
4. **Use Appropriate Zoom Levels**: Set initial zoom based on data extent

## Integration with Existing Features

### With MapToolbar

The shapefile upload works seamlessly with the existing MapToolbar:

```tsx
<div className="relative">
  <div ref={mapRef} className="w-full h-full" />
  <MapToolbar map={mapInstanceRef.current} />
  <ShapefileUpload onGeoJSONLoaded={handleGeoJSONLoaded} />
</div>
```

### With Compliance Checks

Uploaded shapefiles can be used for compliance analysis:

```tsx
const handleGeoJSONLoaded = (geojson: any, fileName: string) => {
  // Add to map
  addLayerToMap(geojson);
  
  // Run compliance checks
  runComplianceChecks(geojson.features);
  
  // Store in database
  saveToDatabase(geojson, fileName);
};
```

## Troubleshooting

### Issue: Shapefile not displaying

**Solutions**:
1. Check browser console for errors
2. Verify shapefile contains valid geometry
3. Ensure coordinate system is supported
4. Check that all required files are in the ZIP

### Issue: Wrong location on map

**Solutions**:
1. Verify coordinate system in .prj file
2. Check if coordinates are in correct order (lon, lat)
3. Ensure projection is properly defined

### Issue: Slow upload/parsing

**Solutions**:
1. Reduce file size by simplifying geometry
2. Split large datasets into smaller files
3. Remove unnecessary attribute fields
4. Use appropriate coordinate precision

## Future Enhancements

Potential improvements for the feature:

- [ ] Support for additional formats (KML, GML, GPX)
- [ ] Attribute table viewer for uploaded features
- [ ] Feature editing capabilities
- [ ] Export modified features back to shapefile
- [ ] Batch upload multiple shapefiles
- [ ] Style editor for uploaded layers
- [ ] Feature filtering and querying
- [ ] Integration with Supabase for persistent storage

## API Reference

### ShapefileUpload Component

#### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onGeoJSONLoaded` | `(geojson: any, fileName: string) => void` | Yes | Callback when GeoJSON is successfully loaded |
| `onError` | `(error: string) => void` | No | Callback when an error occurs |

#### Methods

The component handles file processing internally. No public methods are exposed.

### MapWithShapefileUpload Component

#### Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `height` | `string` | No | `'600px'` | Height of the map container |
| `initialCenter` | `[number, number]` | No | `[-1.5, 6.2]` | Initial map center [lon, lat] |
| `initialZoom` | `number` | No | `13` | Initial zoom level |

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the demo page at `/shapefile-demo`
3. Consult OpenLayers documentation: https://openlayers.org/
4. Check shpjs documentation: https://github.com/calvinmetcalf/shapefile-js

## License

This feature is part of the Building Compliance Web App project.
