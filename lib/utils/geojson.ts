import * as turf from '@turf/turf';

export function parseGeoJSON(data: any): any {
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    
    if (!parsed.type || (parsed.type !== 'Feature' && parsed.type !== 'FeatureCollection' && parsed.type !== 'Polygon')) {
      throw new Error('Invalid GeoJSON format');
    }

    return parsed;
  } catch (error) {
    throw new Error(`Failed to parse GeoJSON: ${error}`);
  }
}

export function validatePolygon(geometry: any): boolean {
  try {
    if (geometry.type !== 'Polygon') {
      return false;
    }

    const polygon = turf.polygon(geometry.coordinates);
    return turf.booleanValid(polygon);
  } catch {
    return false;
  }
}

export function calculateArea(geometry: any): number {
  try {
    const polygon = turf.polygon(geometry.coordinates);
    return turf.area(polygon);
  } catch {
    return 0;
  }
}

export function calculateSetback(buildingGeometry: any, parcelGeometry: any): number {
  try {
    const building = turf.polygon(buildingGeometry.coordinates);
    const parcel = turf.polygon(parcelGeometry.coordinates);
    const parcelBoundary = turf.polygonToLine(parcel);
    
    const distance = turf.pointToLineDistance(
      turf.centroid(building),
      parcelBoundary as any,
      { units: 'meters' }
    );
    
    return distance;
  } catch {
    return 0;
  }
}

export function bufferPolygon(geometry: any, distance: number): any {
  try {
    const polygon = turf.polygon(geometry.coordinates);
    const buffered = turf.buffer(polygon, distance, { units: 'meters' });
    return buffered;
  } catch {
    return null;
  }
}
