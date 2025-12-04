/**
 * API Request and Response Type Definitions
 * All API routes should use these types for type safety
 */

// ===== Common Types =====

export interface ApiError {
  error: string;
  details?: string;
  code?: string;
}

export interface ApiSuccess<T = unknown> {
  data: T;
  message?: string;
}

// ===== Parcel Types =====

export interface CreateParcelRequest {
  project_id: string;
  geom: GeoJSON.Geometry;
  zone_type?: 'residential' | 'commercial' | 'industrial' | 'agricultural' | 'mixed';
  address?: string;
  plot_number: string;
  owner_name?: string;
  owner_contact?: string;
  owner_email?: string;
  land_use?: string;
  area_m2?: number;
}

export interface ParcelResponse {
  id: string;
  project_id: string;
  geom: GeoJSON.Geometry;
  zone_type: string;
  address?: string;
  plot_number: string;
  owner_name?: string;
  owner_contact?: string;
  owner_email?: string;
  land_use?: string;
  area_m2?: number;
  created_at: string;
  updated_at: string;
}

// ===== Project Types =====

export interface CreateProjectRequest {
  name: string;
  client?: string;
  description?: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  client?: string;
  description?: string;
  status: 'draft' | 'active' | 'completed' | 'archived';
  created_by: string;
  created_at: string;
  updated_at: string;
}

// ===== Building Types =====

export interface CreateBuildingRequest {
  project_id: string;
  footprint: GeoJSON.Geometry;
  height_m?: number;
  floors?: number;
  use_type?: 'residential' | 'commercial' | 'industrial' | 'institutional' | 'mixed';
  floor_area_m2?: number;
  parking_spaces?: number;
}

export interface BuildingResponse {
  id: string;
  project_id: string;
  footprint: GeoJSON.Geometry;
  height_m?: number;
  floors?: number;
  use_type: string;
  floor_area_m2?: number;
  parking_spaces?: number;
  created_at: string;
  updated_at: string;
}

// ===== Aerial Image Types =====

export interface CreateAerialImageRequest {
  name: string;
  file: File;
  bounds: [number, number, number, number]; // [west, south, east, north]
  isGeoreferenced: boolean;
}

export interface UpdateAerialImageRequest {
  id: string;
  name?: string;
  bounds?: [number, number, number, number];
}

export interface AerialImageResponse {
  id: string;
  name: string;
  file_path: string;
  file_size: number;
  bounds: [number, number, number, number];
  is_georeferenced: boolean;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

// ===== Notification Types =====

export interface NotificationRequest {
  to: string;
  message: string;
  type: 'sms' | 'whatsapp' | 'email';
  subject?: string; // For email only
}

export interface NotificationResponse {
  success: boolean;
  message: string;
}

// ===== Compliance Check Types =====

export interface ComplianceCheckRequest {
  project_id: string;
}

export interface ComplianceCheckResponse {
  id: string;
  project_id: string;
  status: 'pass' | 'fail' | 'pending';
  issues: ComplianceIssue[];
  checked_at: string;
}

export interface ComplianceIssue {
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  location?: GeoJSON.Geometry;
}

// ===== Search Types =====

export interface SearchRequest {
  query: string;
  filters?: Record<string, unknown>;
  limit?: number;
  offset?: number;
}

export interface SearchResponse<T> {
  results: T[];
  total: number;
  limit: number;
  offset: number;
}
