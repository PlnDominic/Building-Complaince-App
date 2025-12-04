# Comprehensive GIS Mapping Features Documentation

## Overview
This document describes the complete mapping system with cadastral features, search functionality, data visualization, and administrative notifications.

## Features Implemented

### 1. Base Map Layers
**Component:** `MapLayerControl.tsx`

Allows users to switch between multiple base map layers:
- **Street Map (OSM)**: OpenStreetMap standard view
- **Satellite**: High-resolution satellite imagery from Esri
- **Topographic**: Topographic map with elevation data
- **Municipal Plan**: Municipal layout layer

**Usage:**
```tsx
import MapLayerControl from '@/components/MapLayerControl';

<MapLayerControl map={mapInstance} />
```

### 2. Plot/Parcel Boundary Layer
**Component:** `EnhancedMap.tsx`

Displays cadastral parcels with:
- Color-coded zones (residential, commercial, industrial, mixed-use)
- Plot number labels
- Clickable parcels for detailed information
- Owner information overlay

**Zone Color Scheme:**
- 🟢 **Green**: Residential
- 🟡 **Yellow**: Commercial
- 🔴 **Red**: Industrial
- 🟣 **Purple**: Mixed Use

### 3. Search and Query
**Component:** `MapSearch.tsx`

Advanced search functionality:
- Search by plot number
- Search by owner name
- Search by land use zone
- Search by coordinates (lon, lat format)
- Real-time search suggestions
- Automatic map zoom to selected results

**API Endpoint:** `/api/parcels/search?q={query}`

### 4. Attribute Table / Data Panel
**Component:** `AttributePanel.tsx`

Side panel displaying:
- Complete parcel attributes
- Owner information
- Plot measurements (area in m² and acres)
- Land use classification
- Export functionality

**Export Formats:**
- CSV
- Excel (XLSX)
- PDF

### 5. Interactive Map Features
**Component:** `EnhancedMap.tsx`

- Click to select parcels
- Visual highlighting of selected parcels
- Toggle plot number labels
- Interactive legend
- Zoom to fit all parcels

### 6. Administrative Notifications
**Module:** `lib/notifications.ts`

Notification channels:
- **SMS**: Via Twilio
- **WhatsApp**: Via Twilio WhatsApp API
- **Email**: Custom email service

**Functions:**
```typescript
import { sendSMS, sendWhatsApp, sendEmail, notifyParcelUpdate } from '@/lib/notifications';

// Send SMS
await sendSMS('+233123456789', 'Your message');

// Send WhatsApp
await sendWhatsApp('+233123456789', 'Your message');

// Send Email
await sendEmail('user@example.com', 'Subject', 'Message');

// Notify parcel update
await notifyParcelUpdate('parcel-123', 'Plot 45', 'Ownership Transfer');
```

## Database Schema

### Enhanced Parcels Table
```sql
parcels:
  - id (PRIMARY KEY)
  - project_id (FOREIGN KEY)
  - plot_number (VARCHAR)
  - owner_name (VARCHAR)
  - owner_contact (VARCHAR)
  - owner_email (VARCHAR)
  - zone_type (VARCHAR)
  - land_use (VARCHAR)
  - area_m2 (NUMERIC)
  - deed_number (VARCHAR)
  - registration_date (DATE)
  - geom (GEOMETRY)
  - status (VARCHAR)
  - last_updated (TIMESTAMP)
```

### Parcel History
```sql
parcel_history:
  - id (PRIMARY KEY)
  - parcel_id (FOREIGN KEY)
  - changed_by (FOREIGN KEY to users)
  - change_type (VARCHAR)
  - old_values (JSONB)
  - new_values (JSONB)
  - changed_at (TIMESTAMP)
```

### Notifications
```sql
notifications:
  - id (PRIMARY KEY)
  - user_id (FOREIGN KEY)
  - parcel_id (FOREIGN KEY)
  - notification_type (VARCHAR)
  - channel (VARCHAR)
  - recipient (VARCHAR)
  - message (TEXT)
  - status (VARCHAR)
  - sent_at (TIMESTAMP)
```

## Installation

1. **Install Dependencies:**
```bash
npm install xlsx papaparse
```

2. **Configure Environment Variables:**
```env
# Twilio Configuration
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone
TWILIO_WHATSAPP_NUMBER=your_whatsapp_number
```

3. **Run Database Migrations:**
```bash
# Apply the enhanced schema
psql -U postgres -d your_database -f database/enhanced-schema.sql
```

## Usage Example

### Complete Enhanced Map Implementation

```tsx
'use client';

import { useEffect, useState } from 'react';
import EnhancedMap from '@/components/EnhancedMap';

export default function MapPage() {
  const [parcels, setParcels] = useState([]);
  const [buildings, setBuildings] = useState([]);

  useEffect(() => {
    async function loadData() {
      const parcelRes = await fetch('/api/parcels');
      const parcelData = await parcelRes.json();
      setParcels(parcelData);

      const buildingRes = await fetch('/api/buildings');
      const buildingData = await buildingRes.json();
      setBuildings(buildingData);
    }
    loadData();
  }, []);

  const handleParcelClick = (parcel) => {
    console.log('Selected parcel:', parcel);
  };

  return (
    <div className="w-full h-screen">
      <EnhancedMap
        parcels={parcels}
        buildings={buildings}
        height="100vh"
        onParcelClick={handleParcelClick}
      />
    </div>
  );
}
```

### Send Notifications

```tsx
import { notifyParcelUpdate, notifyComplianceCheck } from '@/lib/notifications';

// Notify owner about parcel update
await notifyParcelUpdate(
  'parcel-123',
  'Plot 45',
  'Zoning Change',
  '+233123456789',
  'owner@example.com'
);

// Notify about compliance check
await notifyComplianceCheck(
  'project-456',
  'pass',
  '+233123456789',
  'developer@example.com'
);
```

## API Endpoints

### Search Parcels
```
GET /api/parcels/search?q={query}
```
Returns matching parcels with ranking.

### Notifications
```
POST /api/notifications/email
Body: { to, subject, message }
```
Sends email notification.

## Key Features Summary

✅ Multiple base map layers (Street, Satellite, Topo, Municipal)  
✅ Color-coded parcel zones with labels  
✅ Advanced search (plot, owner, zone, coordinates)  
✅ Interactive attribute panel with export (CSV, Excel, PDF)  
✅ SMS/WhatsApp/Email notifications via Twilio  
✅ Full-text search with PostgreSQL  
✅ Parcel change history tracking  
✅ Click-to-select parcels  
✅ Responsive design  
✅ Row-level security policies  

## Next Steps

1. Configure Twilio credentials in environment variables
2. Run the database schema migration
3. Import existing parcel data
4. Test search and notification features
5. Customize styling and branding

## Support

For issues or questions, refer to:
- [Leaflet Documentation](https://leafletjs.com/)
- [OpenLayers Documentation](https://openlayers.org/)
- [Twilio API Documentation](https://www.twilio.com/docs)
- [PostGIS Documentation](https://postgis.net/documentation/)
