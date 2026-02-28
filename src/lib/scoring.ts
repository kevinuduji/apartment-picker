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
      scores: { price: 50, commute: 50, sqft: 50, safety: 50, amenities: 50 },
      weightedTotal: 50,
    }));
  }

  // Extract raw values
  const prices = listings.map(l => l.price);
  const commutes = listings.map(l => l.commuteMinutes);
  const sqfts = listings.map(l => l.sqft);
  const safeties = listings.map(l => l.safetyScore);
  const amenityCounts = listings.map(l => weightedAmenityCount(l.amenities));

  const minPrice = Math.min(...prices), maxPrice = Math.max(...prices);
  const minCommute = Math.min(...commutes), maxCommute = Math.max(...commutes);
  const minSqft = Math.min(...sqfts), maxSqft = Math.max(...sqfts);
  const minSafety = Math.min(...safeties), maxSafety = Math.max(...safeties);
  const minAmenities = Math.min(...amenityCounts), maxAmenities = Math.max(...amenityCounts);

  const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);

  return listings.map(listing => {
    const scores: ComputedScores = {
      price: normalize(listing.price, minPrice, maxPrice, true),       // lower price = higher score
      commute: normalize(listing.commuteMinutes, minCommute, maxCommute, true), // shorter = better
      sqft: normalize(listing.sqft, minSqft, maxSqft, false),
      safety: normalize(listing.safetyScore, minSafety, maxSafety, false),
      amenities: scoreAmenities(weightedAmenityCount(listing.amenities), minAmenities, maxAmenities),
    };

    const weightedTotal = totalWeight === 0
      ? 50
      : (
          scores.price * weights.price +
          scores.commute * weights.commute +
          scores.sqft * weights.sqft +
          scores.safety * weights.safety +
          scores.amenities * weights.amenities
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
