# Quick Start Guide - Enhanced Mapping Features

## 🚀 Installation Steps

### 1. Install Required Dependencies
```bash
npm install xlsx papaparse
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon key
- `TWILIO_ACCOUNT_SID`: Twilio account SID (for SMS/WhatsApp)
- `TWILIO_AUTH_TOKEN`: Twilio auth token
- `TWILIO_PHONE_NUMBER`: Your Twilio phone number
- `TWILIO_WHATSAPP_NUMBER`: Your Twilio WhatsApp number

### 3. Apply Database Schema
Run the enhanced schema SQL file in your Supabase SQL editor:
```bash
# Copy the contents of database/enhanced-schema.sql
# Paste into Supabase SQL Editor and execute
```

Or use psql:
```bash
psql -U postgres -d your_database -f database/enhanced-schema.sql
```

### 4. Use the Enhanced Map Component

```tsx
import EnhancedMap from '@/components/EnhancedMap';

export default function Page() {
  return (
    <EnhancedMap 
      parcels={parcels}
      buildings={buildings}
      height="100vh"
      onParcelClick={(parcel) => console.log(parcel)}
    />
  );
}
```

## 📦 Components Created

1. **MapLayerControl.tsx** - Switch between map layers
2. **MapSearch.tsx** - Search parcels by plot, owner, coordinates
3. **AttributePanel.tsx** - Display and export parcel data
4. **EnhancedMap.tsx** - Complete map with all features

## 🗄️ API Routes Created

- `/api/parcels/search` - Search parcels
- `/api/notifications/email` - Send email notifications

## 🔔 Notification System

```typescript
import { sendSMS, sendWhatsApp, notifyParcelUpdate } from '@/lib/notifications';

// Send SMS
await sendSMS('+233123456789', 'Your plot has been updated');

// Send WhatsApp
await sendWhatsApp('+233123456789', 'Compliance check passed');

// Notify parcel update
await notifyParcelUpdate('parcel-id', 'Plot 45', 'Zone Change', '+233123456789');
```

## ✨ Features Available

- ✅ Multiple base layers (Street, Satellite, Topographic, Municipal)
- ✅ Color-coded parcel zones
- ✅ Plot number labels (toggle on/off)
- ✅ Search by plot, owner, zone, coordinates
- ✅ Click to view parcel details
- ✅ Export data (CSV, Excel, PDF)
- ✅ SMS/WhatsApp/Email notifications
- ✅ Full-text search with PostgreSQL
- ✅ Parcel history tracking

## 🎨 Zone Color Scheme

- 🟢 Green = Residential
- 🟡 Yellow = Commercial
- 🔴 Red = Industrial
- 🟣 Purple = Mixed Use

## 📚 Documentation

See [MAPPING_FEATURES.md](./MAPPING_FEATURES.md) for complete documentation.

## 🧪 Testing

1. Start the development server:
```bash
npm run dev
```

2. Navigate to your map page
3. Test layer switching in the top-right control
4. Use search bar to find parcels
5. Click parcels to view details
6. Export data using the side panel

## 🔧 Troubleshooting

**Search not working?**
- Ensure database schema is applied
- Check that parcels have `plot_number` and `owner_name` fields

**Notifications failing?**
- Verify Twilio credentials in `.env.local`
- Check that phone numbers include country code (e.g., +233...)

**Map not displaying parcels?**
- Verify parcel data has valid `geom` field in GeoJSON format
- Check browser console for errors

## 📞 Support

For detailed documentation, see:
- [MAPPING_FEATURES.md](./MAPPING_FEATURES.md)
- [PRD.md](./PRD.md)
