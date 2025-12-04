1. Executive Summary & Objectives

Product Name: Building Compliance Web App
Purpose:
A web-based system to evaluate the compliance of building layouts and site plans against the Ghana Building Code (GS 1207:2018) using spatial and rule-based analysis.

Objectives:

Automate building layout compliance checks (setbacks, site coverage, height, parking, access, and fire egress).

Provide planners and developers with instant visual and tabular compliance feedback.

Reduce human error and review time in planning approval workflows.

Create a reusable, data-driven rule engine adaptable to local planning regulations.

2. Core Features (User Stories + Acceptance Criteria)
User Story	Acceptance Criteria
As a developer, I want to upload a building layout (GeoJSON, DXF, or shapefile) to check if it meets code requirements.	The app validates file format, extracts geometry, and computes compliance scores for each rule.
As a planner, I want to visualize setbacks, building footprints, and boundary distances.	Map view displays parcel boundary, building footprint, and setback buffer zones in color-coded layers.
As an admin, I want to configure rule parameters (setback distances, max coverage, etc.) by zone type.	Admin dashboard supports CRUD operations for rule parameters stored in JSON format.
As a user, I want to generate a compliance report (PDF).	Clicking “Generate Report” outputs a formatted PDF summarizing each rule’s pass/fail status with references to GS 1207:2018 sections.
As a municipal reviewer, I want to view compliance results of multiple projects.	Dashboard lists all projects with compliance summary (e.g., 85% pass, 15% fail).
As a system, I must prevent unauthorized access to restricted admin functions.	Role-based authentication via Supabase Auth; JWT-based access control.
3. Functional Specifications
3.1 Frontend (React + Next.js)

Framework: Next.js 15 with TypeScript and TailwindCSS.

Components:

Map canvas: OpenLayers (primary) or Leaflet (fallback).

Drawing tools for building and parcel polygons.

Compliance dashboard with charts and rule tables.

Report generation view (uses jsPDF or server-side PDF endpoint).

Admin panel for rule management.

3.2 Backend (Supabase with PostGIS)

Database: PostgreSQL 15 with PostGIS 3.3 extension.

Auth: Supabase Auth (email/password, OAuth).

Storage: Supabase Storage for uploaded plans and reports.

Functions (Edge): Custom rule-check evaluators written in TypeScript.

3.3 Data Model
Table	Description	Key Fields
users	Registered users with roles.	id, email, role (‘planner’, ‘admin’, ‘developer’)
projects	Project-level data.	id, name, client, created_by, status
parcels	Site boundaries.	id, project_id, geom (Polygon), area_m2
buildings	Building footprints.	id, project_id, footprint (Polygon), height_m, floors, use_type
rules	Code parameters per jurisdiction/zone.	id, slug, label, params_json, zone_type
checks	Results of compliance tests.	id, building_id, rule_id, status (‘pass/fail’), message, value, required
reports	Generated summaries.	id, project_id, pdf_url, timestamp
4. Rule-Engine Logic (Compliance Checks)

Core Checks Based on GS 1207:2018

Setbacks (Section 5.4.3.1):
Front: ≥ 6 m; Rear: ≥ 3 m; Sides: ≥ 2 m for single dwelling units.

Site Coverage (5.4.5):
Max 60% built-up area for residential plots.

Building Height (5.4.6):
Max 12 m or 3 floors for low-rise residential; adjustable by zoning.

Parking (7.8.1):
≥ 1 parking space per 50 m² of floor area.

Fire Access (10.2):
Access route ≥ 3.5 m wide to all sides for emergency vehicles.

Implementation Examples (PostGIS):

-- A. Setback validation
SELECT b.id,
  ST_Distance(ST_Boundary(p.geom), b.footprint) AS setback_m,
  CASE WHEN ST_Distance(ST_Boundary(p.geom), b.footprint) >= 6 THEN 'pass'
       ELSE 'fail' END AS status
FROM buildings b
JOIN parcels p ON p.project_id = b.project_id;

-- B. Site coverage
SELECT project_id,
  (SUM(ST_Area(b.footprint)) / ST_Area(p.geom))*100 AS coverage_pct
FROM buildings b
JOIN parcels p ON b.project_id = p.project_id
GROUP BY project_id;

5. System Architecture

Components:

Frontend (Next.js) – UI, authentication, map drawing, report visualization.

API Layer (Supabase Edge Functions) – Exposes REST endpoints for project CRUD and rule evaluation.

Database (PostgreSQL + PostGIS) – Stores geometry, metadata, and rule configurations.

Storage Service – Handles uploads (GeoJSON, DXF, shapefiles) and generated reports.

Rule Engine – Evaluates compliance by running SQL and returning structured results.

Architecture Diagram (text form):

[Client Browser]
     ↓
[Next.js Frontend]  → (Supabase Auth)
     ↓
[Supabase Edge Functions (API)]
     ↓
[PostgreSQL + PostGIS] ↔ [Storage]

6. APIs & Endpoints
Endpoint	Method	Purpose	Auth
/api/projects	GET/POST	List or create projects	Authenticated
/api/projects/:id	GET	Retrieve project details	Authenticated
/api/parcels	POST	Upload parcel geometry	Authenticated
/api/buildings	POST	Upload building footprint	Authenticated
/api/checks/run/:project_id	POST	Execute compliance rules	Authenticated
/api/rules	GET	Retrieve rule set (e.g., residential)	Public
/api/rules	POST	Create/update rule parameters	Admin only
/api/reports/:id	GET	Fetch generated PDF	Authenticated

Response Example:

{
  "rule": "setback_front",
  "value": 5.4,
  "required": 6,
  "status": "fail",
  "reference": "GS 1207:2018 Sec 5.4.3.1"
}

7. Non-Functional Requirements
Category	Specification
Performance	Compliance checks must execute in ≤ 3 s for ≤ 10 buildings per parcel.
Scalability	Horizontal scaling via Supabase Edge Functions; DB replication enabled.
Security	JWT-based auth; RBAC for Admin/Planner/Developer roles.
Data integrity	PostGIS constraints (geometry type, SRID 4326/3857 consistency).
Auditability	Store all check results with timestamps and rule versions.
Accessibility	WCAG 2.1 AA-compliant interface.
Localization	Support English + local Ghanaian language translation files.
8. Development Milestones & Deliverables
Phase	Duration	Deliverables
Phase 1 – Foundation	3 weeks	DB schema (PostGIS), Supabase setup, Auth module, GeoJSON upload & map display
Phase 2 – Core Engine	4 weeks	Implement rule engine (setbacks, coverage, height), PDF report generation
Phase 3 – Admin & UI Polish	3 weeks	Rule management UI, multi-user roles, responsive dashboard
Phase 4 – Extended Rules	4 weeks	Add parking, fire access, egress checks, compliance analytics
Phase 5 – Deployment	2 weeks	CI/CD via Vercel (frontend) + Supabase (backend), documentation & handover