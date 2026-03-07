import { Listing, Weights, ComputedScores, AmenityItem } from '../types';

/**
 * Normalize a value to 0–100 range.
 * If invert=true, lower values get higher scores (e.g., for price and commute).
 */
function normalize(value: number, min: number, max: number, invert = false): number {
  if (min === max) return 50;
  const normalized = ((value - min) / (max - min)) * 100;
  return invert ? 100 - normalized : normalized;
}

/**
 * Weighted amenity count: great=1.5, ok=1.0, poor=0.5, unrated=1.0
 */
function weightedAmenityCount(amenities: AmenityItem[]): number {
  return amenities.reduce((sum, a) => {
    if (a.rating === 'great') return sum + 1.5;
    if (a.rating === 'poor')  return sum + 0.5;
    return sum + 1.0; // ok or unrated
  }, 0);
}

/**
 * Score a listing's amenities count relative to the group.
 * More amenities = higher score.
 */
function scoreAmenities(count: number, minCount: number, maxCount: number): number {
  return normalize(count, minCount, maxCount, false);
}

/**
 * Compute normalized 0–100 scores for each factor across all listings.
 * Returns listings with scores and weightedTotal added.
 */
export function computeScores(listings: Listing[], weights: Weights): Listing[] {
  if (listings.length === 0) return [];
  if (listings.length === 1) {
    return listings.map(l => ({
      ...l,
      scores: {
        price: 50, commute: 50, sqft: 50, safety: 50, amenities: 50,
        bathrooms: 50, roommates: 50, aesthetic: 50, furnished: 50, quality: 50, centralized: 50
      },
      weightedTotal: 50,
    }));
  }

  // Use real distance data for commute scoring when available, else fall back to commuteMinutes
  const useDistance = listings.some(l => l.distanceData?.avgKm !== undefined);

  // Extract raw values
  const prices = listings.map(l => l.price);
  const sqfts = listings.map(l => l.sqft);
  const safeties = listings.map(l => l.safetyScore);
  const amenityCounts = listings.map(l => weightedAmenityCount(l.amenities));
  const bathrooms = listings.map(l => l.bathrooms);
  const roommates = listings.map(l => l.roommatesCount);
  const aesthetics = listings.map(l => l.aestheticRating || 5);
  const qualities = listings.map(l => l.buildingQuality || 5);
  const centralized = listings.map(l => l.centralizedRating || 5);

  const rawCommutes: (number | null)[] = useDistance
    ? listings.map(l => l.distanceData?.avgKm ?? null)
    : listings.map(l => l.commuteMinutes);
  const validCommutes = rawCommutes.filter((v): v is number => v !== null);

  const minPrice = Math.min(...prices), maxPrice = Math.max(...prices);
  const minCommute = validCommutes.length ? Math.min(...validCommutes) : 0;
  const maxCommute = validCommutes.length ? Math.max(...validCommutes) : 1;
  const minSqft = Math.min(...sqfts), maxSqft = Math.max(...sqfts);
  const minSafety = Math.min(...safeties), maxSafety = Math.max(...safeties);
  const minAmenities = Math.min(...amenityCounts), maxAmenities = Math.max(...amenityCounts);
  const minBathrooms = Math.min(...bathrooms), maxBathrooms = Math.max(...bathrooms);
  const minRoommates = Math.min(...roommates), maxRoommates = Math.max(...roommates);
  const minAesthetic = Math.min(...aesthetics), maxAesthetic = Math.max(...aesthetics);
  const minQuality = Math.min(...qualities), maxQuality = Math.max(...qualities);
  const minCentralized = Math.min(...centralized), maxCentralized = Math.max(...centralized);

  const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);

  return listings.map((listing, i) => {
    const commuteRaw = rawCommutes[i];
    const commuteScore = commuteRaw !== null
      ? normalize(commuteRaw, minCommute, maxCommute, true) // shorter/closer = better
      : 50; // neutral when no data

    const scores: ComputedScores = {
      price: normalize(listing.price, minPrice, maxPrice, true),
      commute: commuteScore,
      sqft: normalize(listing.sqft, minSqft, maxSqft, false),
      safety: normalize(listing.safetyScore, minSafety, maxSafety, false),
      amenities: scoreAmenities(weightedAmenityCount(listing.amenities), minAmenities, maxAmenities),
      bathrooms: normalize(listing.bathrooms, minBathrooms, maxBathrooms, false),
      roommates: normalize(listing.roommatesCount, minRoommates, maxRoommates, true), // fewer = better
      aesthetic: normalize(listing.aestheticRating || 5, minAesthetic, maxAesthetic, false),
      furnished: listing.isFurnished ? 100 : 0,
      quality: normalize(listing.buildingQuality || 5, minQuality, maxQuality, false),
      centralized: normalize(listing.centralizedRating || 5, minCentralized, maxCentralized, false),
    };

    const weightedTotal = totalWeight === 0
      ? 50
      : (
          scores.price * weights.price +
          scores.commute * weights.commute +
          scores.sqft * weights.sqft +
          scores.safety * weights.safety +
          scores.amenities * weights.amenities +
          scores.bathrooms * weights.bathrooms +
          scores.roommates * (weights.roommates ?? 0) +
          scores.aesthetic * (weights.aesthetic ?? 0) +
          scores.furnished * (weights.furnished ?? 0) +
          scores.quality * (weights.quality ?? 0) +
          scores.centralized * (weights.centralized ?? 0)
        ) / totalWeight;

    return { ...listing, scores, weightedTotal: Math.round(weightedTotal) };
  });
}

/**
 * Get color class based on score value
 */
export function scoreColor(score: number): string {
  if (score >= 70) return 'high';
  if (score >= 40) return 'mid';
  return 'low';
}

/**
 * Get bar fill color based on score
 */
export function scoreBarColor(score: number): string {
  if (score >= 70) return '#16a34a';
  if (score >= 40) return '#ca8a04';
  return '#dc2626';
}

/**
 * Format currency
 */
export function formatPrice(price: number): string {
  return '$' + price.toLocaleString();
}

/**
 * Format score as percentage string
 */
export function formatScore(score: number): string {
  return Math.round(score).toString();
}

/**
 * Rank listings by weighted total score
 */
export function rankListings(listings: Listing[]): Listing[] {
  return [...listings].sort((a, b) => (b.weightedTotal ?? 0) - (a.weightedTotal ?? 0));
}
