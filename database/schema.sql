-- Enable PostGIS Extension
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  role VARCHAR(50) DEFAULT 'developer' CHECK (role IN ('developer', 'planner', 'admin')),
  full_name VARCHAR(255),
  organization VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Projects table
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  client VARCHAR(255),
  description TEXT,
  status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected')),
  created_by UUID REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Parcels table (site boundaries)
CREATE TABLE IF NOT EXISTS public.parcels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  geom GEOMETRY(Polygon, 4326) NOT NULL,
  area_m2 DOUBLE PRECISION,
  zone_type VARCHAR(100) DEFAULT 'residential',
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT valid_geometry CHECK (ST_IsValid(geom))
);

-- Create spatial index for parcels
CREATE INDEX IF NOT EXISTS idx_parcels_geom ON public.parcels USING GIST(geom);

-- Buildings table (building footprints)
CREATE TABLE IF NOT EXISTS public.buildings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  footprint GEOMETRY(Polygon, 4326) NOT NULL,
  height_m DOUBLE PRECISION,
  floors INTEGER,
  use_type VARCHAR(100) DEFAULT 'residential',
  floor_area_m2 DOUBLE PRECISION,
  parking_spaces INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT valid_footprint CHECK (ST_IsValid(footprint))
);

-- Create spatial index for buildings
CREATE INDEX IF NOT EXISTS idx_buildings_footprint ON public.buildings USING GIST(footprint);

-- Rules table (compliance parameters)
CREATE TABLE IF NOT EXISTS public.rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(100) NOT NULL UNIQUE,
  label VARCHAR(255) NOT NULL,
  description TEXT,
  params_json JSONB NOT NULL,
  zone_type VARCHAR(100) DEFAULT 'residential',
  code_reference VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Checks table (compliance test results)
CREATE TABLE IF NOT EXISTS public.checks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  building_id UUID REFERENCES public.buildings(id) ON DELETE CASCADE,
  rule_id UUID REFERENCES public.rules(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('pass', 'fail', 'warning')),
  message TEXT,
  value DOUBLE PRECISION,
  required DOUBLE PRECISION,
  details JSONB,
  checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Reports table (generated compliance reports)
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  pdf_url TEXT,
  summary JSONB,
  generated_by UUID REFERENCES public.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default rules based on Ghana Building Code GS 1207:2018
INSERT INTO public.rules (slug, label, description, params_json, zone_type, code_reference) VALUES
('setback_front', 'Front Setback', 'Minimum distance from front property boundary', '{"min_distance_m": 6}', 'residential', 'GS 1207:2018 Section 5.4.3.1'),
('setback_rear', 'Rear Setback', 'Minimum distance from rear property boundary', '{"min_distance_m": 3}', 'residential', 'GS 1207:2018 Section 5.4.3.1'),
('setback_side', 'Side Setback', 'Minimum distance from side property boundaries', '{"min_distance_m": 2}', 'residential', 'GS 1207:2018 Section 5.4.3.1'),
('site_coverage', 'Site Coverage', 'Maximum percentage of built-up area', '{"max_percentage": 60}', 'residential', 'GS 1207:2018 Section 5.4.5'),
('building_height', 'Building Height', 'Maximum building height for low-rise residential', '{"max_height_m": 12, "max_floors": 3}', 'residential', 'GS 1207:2018 Section 5.4.6'),
('parking', 'Parking Requirements', 'Minimum parking spaces based on floor area', '{"spaces_per_m2": 0.02}', 'residential', 'GS 1207:2018 Section 7.8.1'),
('fire_access', 'Fire Access', 'Minimum width for emergency vehicle access', '{"min_width_m": 3.5}', 'residential', 'GS 1207:2018 Section 10.2')
ON CONFLICT (slug) DO NOTHING;

-- Function to calculate site coverage
CREATE OR REPLACE FUNCTION calculate_site_coverage(p_project_id UUID)
RETURNS DOUBLE PRECISION AS $$
DECLARE
  coverage_pct DOUBLE PRECISION;
BEGIN
  SELECT 
    (SUM(ST_Area(b.footprint::geography)) / ST_Area(p.geom::geography)) * 100
  INTO coverage_pct
  FROM buildings b
  JOIN parcels p ON p.project_id = b.project_id
  WHERE b.project_id = p_project_id
  GROUP BY p.geom;
  
  RETURN COALESCE(coverage_pct, 0);
END;
$$ LANGUAGE plpgsql;

-- Function to check setbacks
CREATE OR REPLACE FUNCTION check_setbacks(p_building_id UUID, p_side VARCHAR(20))
RETURNS DOUBLE PRECISION AS $$
DECLARE
  min_distance DOUBLE PRECISION;
BEGIN
  SELECT MIN(ST_Distance(
    ST_Boundary(p.geom::geography),
    b.footprint::geography
  ))
  INTO min_distance
  FROM buildings b
  JOIN parcels p ON p.project_id = b.project_id
  WHERE b.id = p_building_id;
  
  RETURN COALESCE(min_distance, 0);
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parcels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can view their own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for projects
CREATE POLICY "Users can view their own projects" ON public.projects
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can create projects" ON public.projects
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own projects" ON public.projects
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own projects" ON public.projects
  FOR DELETE USING (auth.uid() = created_by);

-- RLS Policies for parcels
CREATE POLICY "Users can view parcels of their projects" ON public.parcels
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = parcels.project_id
      AND projects.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can create parcels for their projects" ON public.parcels
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = parcels.project_id
      AND projects.created_by = auth.uid()
    )
  );

-- RLS Policies for buildings
CREATE POLICY "Users can view buildings of their projects" ON public.buildings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = buildings.project_id
      AND projects.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can create buildings for their projects" ON public.buildings
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = buildings.project_id
      AND projects.created_by = auth.uid()
    )
  );

-- RLS Policies for rules (public read, admin write)
CREATE POLICY "Everyone can view rules" ON public.rules
  FOR SELECT USING (true);

CREATE POLICY "Only admins can manage rules" ON public.rules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS Policies for checks
CREATE POLICY "Users can view checks for their projects" ON public.checks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.buildings b
      JOIN public.projects p ON p.id = b.project_id
      WHERE b.id = checks.building_id
      AND p.created_by = auth.uid()
    )
  );

-- RLS Policies for reports
CREATE POLICY "Users can view their own reports" ON public.reports
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = reports.project_id
      AND projects.created_by = auth.uid()
    )
  );
