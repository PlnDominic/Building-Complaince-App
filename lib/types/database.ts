export type UserRole = 'developer' | 'planner' | 'admin';

export type ProjectStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';

export type CheckStatus = 'pass' | 'fail' | 'warning';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  full_name?: string;
  organization?: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  name: string;
  client?: string;
  description?: string;
  status: ProjectStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Parcel {
  id: string;
  project_id: string;
  geom: any;
  area_m2?: number;
  zone_type: string;
  address?: string;
  created_at: string;
}

export interface Building {
  id: string;
  project_id: string;
  footprint: any;
  height_m?: number;
  floors?: number;
  use_type: string;
  floor_area_m2?: number;
  parking_spaces: number;
  created_at: string;
}

export interface Rule {
  id: string;
  slug: string;
  label: string;
  description?: string;
  params_json: Record<string, any>;
  zone_type: string;
  code_reference?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Check {
  id: string;
  building_id: string;
  rule_id: string;
  status: CheckStatus;
  message?: string;
  value?: number;
  required?: number;
  details?: Record<string, any>;
  checked_at: string;
}

export interface Report {
  id: string;
  project_id: string;
  pdf_url?: string;
  summary?: Record<string, any>;
  generated_by?: string;
  created_at: string;
}
