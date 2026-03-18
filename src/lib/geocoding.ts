import type { LatLng, Listing, Destination, ListingDistances } from '../types';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';

const NOMINATIM_HEADERS = {
  'User-Agent': 'NestIQ-ApartmentPicker/1.0',
  'Accept-Language': 'en',
};

export interface PlaceSuggestion {
  displayName: string;  // full formatted address from Nominatim
  shortName: string;    // first segment before the first comma
  coords: LatLng;
  type: string;         // e.g. "restaurant", "city", "suburb"
  category: string;     // e.g. "amenity", "place"
}

export interface SearchBias {
  coords?: LatLng;
  radiusKm?: number;
}

/** 
 * Returns a search bias point based on currently known listings and destinations.
 * This center-biases new searches toward the user's current project area.
 */
export function getComparisonBias(listings: Listing[], destinations?: Destination[]): SearchBias | undefined {
  const points = [
    ...listings.filter(l => l.coords).map(l => l.coords!),
    ...(destinations || []).filter(d => d.coords).map(d => d.coords!)
  ];

  if (points.length === 0) return undefined;

  // Average coords 
  const lat = points.reduce((acc, p) => acc + p.lat, 0) / points.length;
  const lng = points.reduce((acc, p) => acc + p.lng, 0) / points.length;
  return { coords: { lat, lng } };
}

/**
 * Search for place suggestions using Nominatim.
 * Returns up to 5 results. Intended for autocomplete (debounce before calling).
 * An optional bias can be provided to prefer results near a certain location.
 */
export async function searchPlaces(query: string, bias?: SearchBias): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  
  const urlParams: Record<string, string> = {
    q: trimmed,
    format: 'json',
    limit: '5',
    addressdetails: '1',
  };

  // DISCERNMENT: If the user specifically typed a ZIP code or what looks like 
  // a city search (long name, or includes a different state), we might skip 
  // biasing. For now, we skip bias if it's a numeric postal code or if it's 
  // very likely they are looking for a distant place.
  const looksLikePostal = /^\d{5}(-\d{4})?$/.test(trimmed);
  
  if (bias?.coords && !looksLikePostal) {
    // Biasing via viewbox. 1 degree is roughly 111km.
    // We use a default 50km radius for biasing.
    const delta = (bias.radiusKm || 50) / 111;
    const { lat, lng } = bias.coords;
    // viewbox=<x1>,<y1>,<x2>,<y2> where x is longitude and y is latitude
    urlParams.viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
    // Note: Do NOT set bounded=1 so that specific distant queries still work.
  }

  const params = new URLSearchParams(urlParams);
  try {
    const res = await fetch(`${NOMINATIM_BASE}?${params.toString()}`, {
      headers: NOMINATIM_HEADERS,
    });
    if (!res.ok) return [];
    const data = await res.json() as Array<{
      lat: string; lon: string;
      display_name: string;
      type: string;
      class: string;
    }>;
    return data.map(r => ({
      displayName: r.display_name,
      shortName: r.display_name.split(',')[0].trim(),
      coords: { lat: parseFloat(r.lat), lng: parseFloat(r.lon) },
      type: r.type,
      category: r.class,
    }));
  } catch {
    return [];
  }
}

/**
 * Geocode a free-text address string via Nominatim.
 * Returns null on failure or no results.
 */
export async function geocodeAddress(address: string): Promise<LatLng | null> {
  const params = new URLSearchParams({ q: address, format: 'json', limit: '1' });
  try {
    const res = await fetch(`${NOMINATIM_BASE}?${params.toString()}`, {
      headers: NOMINATIM_HEADERS,
    });
    if (!res.ok) return null;
    const data = await res.json() as Array<{ lat: string; lon: string }>;
    if (!data.length) return null;
    return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  } catch {
    return null;
  }
}

/**
 * Geocode a listing by its neighborhood + location.
 * Falls back to just location if the specific query fails.
 */
export async function geocodeListing(listing: Listing): Promise<LatLng | null> {
  if (listing.neighborhood && listing.location) {
    const result = await geocodeAddress(`${listing.neighborhood}, ${listing.location}`);
    if (result) return result;
  }
  return geocodeAddress(listing.location);
}

/** Straight-line (Haversine) distance between two WGS-84 coords, in km. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Compute distances from a listing (with coords) to all resolved destinations.
 * Returns undefined if listing has no coords or no destinations are resolved.
 */
export function computeListingDistances(
  listing: Listing,
  destinations: Destination[]
): ListingDistances | undefined {
  if (!listing.coords) return undefined;

  const resolved = destinations.filter(
    (d): d is Destination & { coords: LatLng } =>
      d.geocodeStatus === 'ok' && d.coords !== undefined
  );
  if (resolved.length === 0) return undefined;

  const distances: Record<string, number> = {};
  let total = 0;
  for (const dest of resolved) {
    const km = haversineKm(listing.coords, dest.coords);
    distances[dest.id] = km;
    total += km;
  }

  return { distances, avgKm: total / resolved.length };
}

/** Recompute distanceData for every listing in an array. */
export function recomputeAllDistances(listings: Listing[], destinations: Destination[]): Listing[] {
  return listings.map(l => ({
    ...l,
    distanceData: computeListingDistances(l, destinations),
  }));
}

/**
 * Batch-geocode listings that don't yet have coords.
 * Respects Nominatim's 1 req/sec policy with a 1100ms delay between calls.
 */
export async function batchGeocode(
  listings: Listing[],
  onProgress?: (updated: Listing[]) => void
): Promise<Listing[]> {
  const results = [...listings];
  for (let i = 0; i < results.length; i++) {
    if (results[i].coords) continue;
    const coords = await geocodeListing(results[i]);
    results[i] = { ...results[i], coords: coords ?? undefined };
    onProgress?.([...results]);
    if (i < results.length - 1) {
      await new Promise(r => setTimeout(r, 1100));
    }
  }
  return results;
}

/** Format a km value for display. Defaults to miles. */
export function formatDistance(km: number, unit: 'km' | 'mi' = 'mi'): string {
  if (unit === 'mi') {
    const miles = km * 0.621371;
    return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
  }
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/**
 * Mock function to automatically grab nearby destinations, food spots, fun spots, 
 * population, etc., based on a location query.
 */
export async function fetchNearbyData(location: string) {
  // Simulate API delay
  await new Promise((r) => setTimeout(r, 600));
  
  // Use string length/chars to generate a deterministic-ish mock value 
  // so the same location roughly yields the same vibe.
  const seed = location.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + location.length;
  
  return {
    populationDensity: 2000 + (seed * 15 % 25000), // e.g. 2k - 27k people per sq mi
    foodSpotsNearby: 5 + (seed * 3 % 120),
    funLocationsNearby: 2 + (seed * 2 % 40),
    centralizedRating: Math.min(10, Math.max(1, (seed % 10) + 1)),
  };
}

