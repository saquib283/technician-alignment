export interface Coordinate {
  lat: number;
  lng: number;
}

export interface RouteResult {
  coordinates: Coordinate[];
  distanceMeters: number;
  durationSeconds: number;
}

/**
 * Uses the free OSRM demo API to fetch the shortest route polyline between two or more points.
 * WARNING: The demo OSRM server is for testing. In production, host your own OSRM instance.
 */
export async function getOptimalRoute(points: Coordinate[]): Promise<RouteResult> {
  if (points.length < 2) return { coordinates: points, distanceMeters: 0, durationSeconds: 0 };

  try {
    // OSRM expects longitude,latitude pairs separated by semicolons
    const coordinatesString = points.map(p => `${p.lng},${p.lat}`).join(';');
    
    // Request geometries=geojson to get the route coordinates
    const url = `https://router.project-osrm.org/route/v1/driving/${coordinatesString}?overview=full&geometries=geojson`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`OSRM API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No route found');
    }

    const route = data.routes[0];
    const coordinates = route.geometry.coordinates; // Array of [lng, lat]
    const distanceMeters = route.distance;
    const durationSeconds = route.duration;

    // Convert back to { lat, lng } format
    return {
      coordinates: coordinates.map((coord: number[]) => ({
        lng: coord[0],
        lat: coord[1]
      })),
      distanceMeters,
      durationSeconds,
    };
  } catch (error) {
    console.error('Failed to get optimal route:', error);
    // Fallback to straight line
    return { coordinates: points, distanceMeters: 0, durationSeconds: 0 };
  }
}

export function calculateDistance(points: Coordinate[]): number {
  if (points.length < 2) return 0;
  let totalDistance = 0;
  
  const toRad = (value: number) => value * Math.PI / 180;
  
  for (let i = 0; i < points.length - 1; i++) {
    const lat1 = points[i].lat;
    const lon1 = points[i].lng;
    const lat2 = points[i+1].lat;
    const lon2 = points[i+1].lng;
    
    const R = 6371e3; // metres
    const φ1 = toRad(lat1);
    const φ2 = toRad(lat2);
    const Δφ = toRad(lat2 - lat1);
    const Δλ = toRad(lon2 - lon1);

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    totalDistance += R * c;
  }
  
  return totalDistance;
}
