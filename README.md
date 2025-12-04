# Building Compliance Web App

A web-based system to evaluate the compliance of building layouts and site plans against the Ghana Building Code (GS 1207:2018) using spatial and rule-based analysis.

## Features

- **Automated Compliance Checks**: Instant validation of setbacks, site coverage, building height, parking, and fire access requirements
- **Visual Mapping**: Interactive map visualization with OpenLayers for parcels, buildings, and setback zones
- **PDF Reports**: Generate detailed compliance reports with code references
- **Rule Management**: Admin panel to configure compliance rules by zone type
- **Role-Based Access**: Authentication system with developer, planner, and admin roles
- **PostGIS Integration**: Spatial analysis using PostgreSQL with PostGIS extension

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, TailwindCSS
- **Backend**: Supabase (PostgreSQL + PostGIS, Auth, Storage)
- **Mapping**: OpenLayers
- **Charts**: Chart.js with react-chartjs-2
- **PDF Generation**: jsPDF
- **Spatial Analysis**: Turf.js, PostGIS

## Prerequisites

- Node.js 18+ and npm
- Supabase account and project
- PostgreSQL 15+ with PostGIS 3.3+ extension

## Installation

For detailed step-by-step setup instructions, see **[SETUP.md](SETUP.md)**

### Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure Supabase**
   
   Edit `.env.local` file with your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
   
   Get these values from: https://supabase.com/dashboard/project/_/settings/api

3. **Set up the database**
   
   Run `database/schema.sql` in your Supabase SQL Editor

4. **Start the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000)

## Database Setup

The database schema includes:

- **users**: User profiles with role-based access (developer, planner, admin)
- **projects**: Project-level data for building compliance checks
- **parcels**: Site boundaries with geometry data
- **buildings**: Building footprints with properties (height, floors, area, parking)
- **rules**: Configurable compliance parameters per zone type
- **checks**: Compliance test results
- **reports**: Generated compliance reports

### Enable PostGIS

In your Supabase SQL editor, run:
```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

Then execute the complete schema from `database/schema.sql`.

## Usage

### 1. Register an Account
- Navigate to `/register` and create an account
- Default role is "developer"

### 2. Create a Project
- Go to "Projects" and click "New Project"
- Enter project name, client, and description

### 3. Draw Site Layout
- Open the project and click "Edit Layout"
- Use drawing tools to create:
  - Parcel boundary (property line)
  - Building footprints with properties

### 4. Run Compliance Checks
- Click "Run Compliance Check" on the project page
- View results in the compliance table
- See pass/fail status for each rule

### 5. Generate Report
- View compliance results
- Generate PDF report for official submission

## Compliance Rules (Ghana Building Code GS 1207:2018)

| Rule | Requirement | Code Reference |
|------|-------------|----------------|
| Front Setback | ≥ 6m | Section 5.4.3.1 |
| Rear Setback | ≥ 3m | Section 5.4.3.1 |
| Side Setbacks | ≥ 2m | Section 5.4.3.1 |
| Site Coverage | ≤ 60% for residential | Section 5.4.5 |
| Building Height | ≤ 12m or 3 floors | Section 5.4.6 |
| Parking | ≥ 1 space per 50m² | Section 7.8.1 |
| Fire Access | ≥ 3.5m access width | Section 10.2 |

## Project Structure

```
BC App/
├── app/                      # Next.js app directory
│   ├── api/                  # API routes
│   │   ├── projects/         # Project CRUD
│   │   ├── parcels/          # Parcel creation
│   │   ├── buildings/        # Building creation
│   │   ├── rules/            # Rule management
│   │   ├── checks/           # Compliance checks
│   │   └── reports/          # Report generation
│   ├── dashboard/            # Dashboard pages
│   │   ├── projects/         # Project management
│   │   └── admin/            # Admin panel
│   ├── login/                # Authentication
│   ├── register/             # User registration
│   └── page.tsx              # Landing page
├── components/               # React components
│   ├── MapViewer.tsx         # Map display component
│   ├── MapEditor.tsx         # Map drawing tools
│   ├── DashboardNav.tsx      # Navigation
│   └── FileUpload.tsx        # File upload component
├── lib/                      # Utilities and helpers
│   ├── supabase/             # Supabase clients
│   ├── types/                # TypeScript types
│   └── utils/                # Utility functions
│       ├── compliance.ts     # Compliance check engine
│       ├── pdf-report.ts     # PDF generation
│       └── geojson.ts        # GeoJSON utilities
└── database/
    └── schema.sql            # Database schema
```

## API Endpoints

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/api/projects` | GET/POST | List or create projects | Required |
| `/api/projects/:id` | GET/PATCH/DELETE | Project details | Required |
| `/api/parcels` | POST | Upload parcel geometry | Required |
| `/api/buildings` | POST | Upload building footprint | Required |
| `/api/checks/run/:project_id` | POST | Execute compliance checks | Required |
| `/api/rules` | GET | Retrieve rules | Public |
| `/api/rules` | POST | Create/update rules | Admin only |
| `/api/reports/:id` | GET | Fetch generated report | Required |

## Development Roadmap

### Phase 1 - Foundation ✅
- Database schema with PostGIS
- Supabase setup
- Auth module
- GeoJSON upload & map display

### Phase 2 - Core Engine ✅
- Rule engine (setbacks, coverage, height)
- PDF report generation

### Phase 3 - Admin & UI Polish ✅
- Rule management UI
- Multi-user roles
- Responsive dashboard

### Phase 4 - Extended Rules
- Parking checks
- Fire access validation
- Egress checks
- Compliance analytics

### Phase 5 - Deployment
- CI/CD setup
- Production deployment
- Documentation & handover

## Contributing

This project is developed for the Bibiani-Anhwiaso-Bekwai Municipal Assembly. For contributions or questions, please contact the development team.

## License

ISC

## Support

For issues or questions, please refer to the PRD.md file or contact the technical team.
