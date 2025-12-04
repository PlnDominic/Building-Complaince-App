-- Enhanced schema for comprehensive GIS mapping features
-- Compatible with existing UUID-based schema

-- Add additional columns to parcels table for cadastral data
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS plot_number VARCHAR(50);
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS owner_name VARCHAR(255);
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS owner_contact VARCHAR(50);
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS owner_email VARCHAR(255);
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS land_use VARCHAR(100);
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS deed_number VARCHAR(100);
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS registration_date DATE;
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE IF EXISTS public.parcels ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

-- Create index on plot_number for fast search
CREATE INDEX IF NOT EXISTS idx_parcels_plot_number ON public.parcels(plot_number);
CREATE INDEX IF NOT EXISTS idx_parcels_owner_name ON public.parcels(owner_name);
CREATE INDEX IF NOT EXISTS idx_parcels_zone_type ON public.parcels(zone_type);

-- Create full-text search index for owner names and plot numbers
CREATE INDEX IF NOT EXISTS idx_parcels_search 
ON public.parcels USING gin(to_tsvector('english', 
  COALESCE(plot_number, '') || ' ' || 
  COALESCE(owner_name, '') || ' ' || 
  COALESCE(zone_type, '')
));

-- Create parcel_history table for tracking changes
CREATE TABLE IF NOT EXISTS public.parcel_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parcel_id UUID REFERENCES public.parcels(id) ON DELETE CASCADE,
  changed_by UUID REFERENCES auth.users(id),
  change_type VARCHAR(50),
  old_values JSONB,
  new_values JSONB,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_parcel_history_parcel_id ON public.parcel_history(parcel_id);
CREATE INDEX IF NOT EXISTS idx_parcel_history_changed_at ON public.parcel_history(changed_at);

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  parcel_id UUID REFERENCES public.parcels(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  notification_type VARCHAR(50),
  channel VARCHAR(20),
  recipient VARCHAR(255),
  subject VARCHAR(255),
  message TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at);

-- Store uploaded shapefiles and their GeoJSON for persistence
CREATE TABLE IF NOT EXISTS public.shapefile_uploads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  feature_count INTEGER DEFAULT 0,
  geojson JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Make uploaded_by optional to allow anonymous uploads on landing page
ALTER TABLE public.shapefile_uploads ALTER COLUMN uploaded_by DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_shapefile_uploads_project_id ON public.shapefile_uploads(project_id);
CREATE INDEX IF NOT EXISTS idx_shapefile_uploads_created_at ON public.shapefile_uploads(created_at);

-- Store uploaded aerial images as base map layers
CREATE TABLE IF NOT EXISTS public.aerial_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  bounds JSONB NOT NULL, -- {north, south, east, west} coordinates
  is_georeferenced BOOLEAN DEFAULT false,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Make uploaded_by optional to allow anonymous uploads
ALTER TABLE public.aerial_images ALTER COLUMN uploaded_by DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_aerial_images_created_at ON public.aerial_images(created_at);

-- Function to automatically update last_updated timestamp
CREATE OR REPLACE FUNCTION update_parcel_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update timestamp on parcel update
DROP TRIGGER IF EXISTS trigger_update_parcel_timestamp ON public.parcels;
CREATE TRIGGER trigger_update_parcel_timestamp
BEFORE UPDATE ON public.parcels
FOR EACH ROW
EXECUTE FUNCTION update_parcel_timestamp();

-- Function to log parcel changes to history
CREATE OR REPLACE FUNCTION log_parcel_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    INSERT INTO parcel_history (parcel_id, change_type, old_values, new_values)
    VALUES (
      NEW.id,
      'update',
      row_to_json(OLD)::jsonb,
      row_to_json(NEW)::jsonb
    );
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO parcel_history (parcel_id, change_type, old_values)
    VALUES (
      OLD.id,
      'delete',
      row_to_json(OLD)::jsonb
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to log parcel changes
DROP TRIGGER IF EXISTS trigger_log_parcel_changes ON public.parcels;
CREATE TRIGGER trigger_log_parcel_changes
AFTER UPDATE OR DELETE ON public.parcels
FOR EACH ROW
EXECUTE FUNCTION log_parcel_changes();

-- Create view for parcel search with full details
CREATE OR REPLACE VIEW public.parcel_search_view AS
SELECT 
  p.id,
  p.plot_number,
  p.owner_name,
  p.owner_contact,
  p.owner_email,
  p.zone_type,
  p.land_use,
  p.area_m2,
  p.deed_number,
  p.status,
  p.geom,
  p.project_id,
  proj.name as project_name,
  ST_AsGeoJSON(p.geom)::json as geom_json,
  to_tsvector('english', 
    COALESCE(p.plot_number, '') || ' ' || 
    COALESCE(p.owner_name, '') || ' ' || 
    COALESCE(p.zone_type, '')
  ) as search_vector
FROM public.parcels p
LEFT JOIN public.projects proj ON p.project_id = proj.id
WHERE p.status = 'active';

-- Function for advanced parcel search
CREATE OR REPLACE FUNCTION public.search_parcels(search_query TEXT)
RETURNS TABLE(
  id UUID,
  plot_number VARCHAR(50),
  owner_name VARCHAR(255),
  zone_type VARCHAR(50),
  area_m2 DOUBLE PRECISION,
  geom_json JSON,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.plot_number,
    p.owner_name,
    p.zone_type,
    p.area_m2,
    ST_AsGeoJSON(p.geom)::json as geom_json,
    ts_rank(p.search_vector, plainto_tsquery('english', search_query)) as rank
  FROM public.parcel_search_view p
  WHERE p.search_vector @@ plainto_tsquery('english', search_query)
  ORDER BY rank DESC
  LIMIT 20;
END;
$$ LANGUAGE plpgsql;

-- Create statistics table for dashboard
CREATE TABLE IF NOT EXISTS public.parcel_statistics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  total_parcels INTEGER,
  total_area_m2 DOUBLE PRECISION,
  residential_count INTEGER,
  commercial_count INTEGER,
  industrial_count INTEGER,
  mixed_use_count INTEGER,
  last_calculated TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Function to calculate parcel statistics
CREATE OR REPLACE FUNCTION public.calculate_parcel_statistics()
RETURNS void AS $$
BEGIN
  DELETE FROM public.parcel_statistics;
  
  INSERT INTO public.parcel_statistics (
    total_parcels,
    total_area_m2,
    residential_count,
    commercial_count,
    industrial_count,
    mixed_use_count
  )
  SELECT 
    COUNT(*),
    SUM(area_m2),
    COUNT(*) FILTER (WHERE zone_type = 'residential'),
    COUNT(*) FILTER (WHERE zone_type = 'commercial'),
    COUNT(*) FILTER (WHERE zone_type = 'industrial'),
    COUNT(*) FILTER (WHERE zone_type = 'mixed_use')
  FROM public.parcels
  WHERE status = 'active';
END;
$$ LANGUAGE plpgsql;

-- Row Level Security Policies
ALTER TABLE public.parcel_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Policy for parcel_history: Users can only view their own changes
DROP POLICY IF EXISTS "parcel_history_select_policy" ON public.parcel_history;
CREATE POLICY "parcel_history_select_policy" ON public.parcel_history
  FOR SELECT
  USING (changed_by = auth.uid() OR EXISTS (
    SELECT 1 FROM public.users WHERE users.id = auth.uid() AND users.role IN ('admin', 'planner')
  ));

-- Policy for notifications: Users can only view their own notifications
DROP POLICY IF EXISTS "notifications_select_policy" ON public.notifications;
CREATE POLICY "notifications_select_policy" ON public.notifications
  FOR SELECT
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.users WHERE users.id = auth.uid() AND users.role = 'admin'
  ));

-- Grant permissions
GRANT SELECT ON public.parcel_search_view TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_parcels(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_parcel_statistics() TO authenticated;
