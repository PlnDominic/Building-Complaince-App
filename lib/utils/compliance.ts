import { SupabaseClient } from '@supabase/supabase-js';
import * as turf from '@turf/turf';

export interface ComplianceResult {
  rule_slug: string;
  rule_label: string;
  status: 'pass' | 'fail' | 'warning';
  value?: number;
  required?: number;
  message: string;
  reference?: string;
}

export async function runComplianceChecks(
  supabase: SupabaseClient,
  projectId: string
): Promise<ComplianceResult[]> {
  const results: ComplianceResult[] = [];

  const { data: project } = await supabase
    .from('projects')
    .select(`
      *,
      parcels (*),
      buildings (*)
    `)
    .eq('id', projectId)
    .single();

  if (!project || !project.parcels || project.parcels.length === 0) {
    throw new Error('Project or parcel not found');
  }

  const { data: rules } = await supabase
    .from('rules')
    .select('*')
    .eq('is_active', true);

  if (!rules) {
    throw new Error('No rules found');
  }

  const parcel = project.parcels[0];
  const buildings = project.buildings || [];

  for (const rule of rules) {
    for (const building of buildings) {
      let checkResult: ComplianceResult | null = null;

      switch (rule.slug) {
        case 'setback_front':
        case 'setback_rear':
        case 'setback_side':
          checkResult = await checkSetback(supabase, building, parcel, rule);
          break;
        case 'site_coverage':
          checkResult = await checkSiteCoverage(supabase, buildings, parcel, rule);
          break;
        case 'building_height':
          checkResult = checkBuildingHeight(building, rule);
          break;
        case 'parking':
          checkResult = checkParking(building, rule);
          break;
        case 'fire_access':
          checkResult = await checkFireAccess(supabase, building, parcel, rule);
          break;
      }

      if (checkResult) {
        results.push(checkResult);

        await supabase.from('checks').insert({
          building_id: building.id,
          rule_id: rule.id,
          status: checkResult.status,
          message: checkResult.message,
          value: checkResult.value,
          required: checkResult.required,
        });
      }
    }

    if (rule.slug === 'site_coverage' && buildings.length > 0) {
      const checkResult = await checkSiteCoverage(supabase, buildings, parcel, rule);
      if (checkResult && !results.find(r => r.rule_slug === 'site_coverage')) {
        results.push(checkResult);
      }
    }
  }

  return results;
}

async function checkSetback(
  supabase: SupabaseClient,
  building: any,
  parcel: any,
  rule: any
): Promise<ComplianceResult> {
  const minDistance = rule.params_json.min_distance_m;

  const { data } = await supabase.rpc('check_setbacks', {
    p_building_id: building.id,
    p_side: rule.slug.replace('setback_', ''),
  });

  const actualDistance = data || 0;

  return {
    rule_slug: rule.slug,
    rule_label: rule.label,
    status: actualDistance >= minDistance ? 'pass' : 'fail',
    value: actualDistance,
    required: minDistance,
    message:
      actualDistance >= minDistance
        ? `${rule.label} meets requirement: ${actualDistance.toFixed(2)}m ≥ ${minDistance}m`
        : `${rule.label} violation: ${actualDistance.toFixed(2)}m < ${minDistance}m`,
    reference: rule.code_reference,
  };
}

async function checkSiteCoverage(
  supabase: SupabaseClient,
  buildings: any[],
  parcel: any,
  rule: any
): Promise<ComplianceResult> {
  const maxPercentage = rule.params_json.max_percentage;

  const { data: coveragePct } = await supabase.rpc('calculate_site_coverage', {
    p_project_id: buildings[0].project_id,
  });

  const actualCoverage = coveragePct || 0;

  return {
    rule_slug: rule.slug,
    rule_label: rule.label,
    status: actualCoverage <= maxPercentage ? 'pass' : 'fail',
    value: actualCoverage,
    required: maxPercentage,
    message:
      actualCoverage <= maxPercentage
        ? `Site coverage complies: ${actualCoverage.toFixed(1)}% ≤ ${maxPercentage}%`
        : `Site coverage exceeds limit: ${actualCoverage.toFixed(1)}% > ${maxPercentage}%`,
    reference: rule.code_reference,
  };
}

function checkBuildingHeight(building: any, rule: any): ComplianceResult {
  const maxHeight = rule.params_json.max_height_m;
  const maxFloors = rule.params_json.max_floors;
  const actualHeight = building.height_m || 0;
  const actualFloors = building.floors || 0;

  const heightPass = actualHeight <= maxHeight;
  const floorsPass = actualFloors <= maxFloors;
  const pass = heightPass && floorsPass;

  return {
    rule_slug: rule.slug,
    rule_label: rule.label,
    status: pass ? 'pass' : 'fail',
    value: actualHeight,
    required: maxHeight,
    message: pass
      ? `Building height complies: ${actualHeight}m (${actualFloors} floors) ≤ ${maxHeight}m (${maxFloors} floors)`
      : `Building height violation: ${actualHeight}m (${actualFloors} floors) > ${maxHeight}m (${maxFloors} floors)`,
    reference: rule.code_reference,
  };
}

function checkParking(building: any, rule: any): ComplianceResult {
  const spacesPerM2 = rule.params_json.spaces_per_m2;
  const floorArea = building.floor_area_m2 || 0;
  const requiredSpaces = Math.ceil(floorArea * spacesPerM2);
  const actualSpaces = building.parking_spaces || 0;

  return {
    rule_slug: rule.slug,
    rule_label: rule.label,
    status: actualSpaces >= requiredSpaces ? 'pass' : 'fail',
    value: actualSpaces,
    required: requiredSpaces,
    message:
      actualSpaces >= requiredSpaces
        ? `Parking complies: ${actualSpaces} spaces ≥ ${requiredSpaces} required`
        : `Parking deficit: ${actualSpaces} spaces < ${requiredSpaces} required`,
    reference: rule.code_reference,
  };
}

async function checkFireAccess(
  supabase: SupabaseClient,
  building: any,
  parcel: any,
  rule: any
): Promise<ComplianceResult> {
  const minWidth = rule.params_json.min_width_m;

  const { data } = await supabase.rpc('check_setbacks', {
    p_building_id: building.id,
    p_side: 'all',
  });

  const accessWidth = data || 0;

  return {
    rule_slug: rule.slug,
    rule_label: rule.label,
    status: accessWidth >= minWidth ? 'pass' : 'warning',
    value: accessWidth,
    required: minWidth,
    message:
      accessWidth >= minWidth
        ? `Fire access complies: ${accessWidth.toFixed(2)}m ≥ ${minWidth}m`
        : `Fire access may be insufficient: ${accessWidth.toFixed(2)}m < ${minWidth}m`,
    reference: rule.code_reference,
  };
}
