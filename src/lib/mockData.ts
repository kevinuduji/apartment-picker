import { Listing, Comparison, DEFAULT_WEIGHTS, INITIAL_ACTIVE_WEIGHTS, AmenityItem } from '../types';

// Sample URL → Listing mappings (used when API key not present or URLs match)
export const SAMPLE_URL_LISTINGS: Record<string, Omit<Listing, 'id' | 'addedAt' | 'scores' | 'weightedTotal'>> = {
  'https://streeteasy.com/building/the-broxton/apt/2b': {
    url: 'https://streeteasy.com/building/the-broxton/apt/2b',
    name: 'The Broxton — 2B UWS',
    price: 3200,
    location: 'Manhattan, NY',
    neighborhood: 'Upper West Side',
    sqft: 720,
    bedrooms: 1,
    bathrooms: 1,
    amenities: [
      { id: 'doorman' },
      { id: 'elevator' },
      { id: 'gym' },
      { id: 'laundry_in_building' },
      { id: 'dishwasher' },
      { id: 'package_room' },
    ] as AmenityItem[],
    safetyScore: 8,
    commuteMinutes: 18,
    notes: 'Newly renovated kitchen, hardwood floors throughout.',
    platform: 'StreetEasy',
    utilitiesMonthly: 80,
    depositMonths: 1,
    brokerFeeMonths: 1,
    roommatesCount: 0,
    aestheticRating: 9,
    isFurnished: false,
    buildingQuality: 8,
  },
  'https://zillow.com/homedetails/brooklyn-williamsburg-loft/': {
    url: 'https://zillow.com/homedetails/brooklyn-williamsburg-loft/',
    name: 'Williamsburg Loft',
    price: 2400,
    location: 'Brooklyn, NY',
    neighborhood: 'Williamsburg',
    sqft: 850,
    bedrooms: 1,
    bathrooms: 1,
    amenities: [
      { id: 'rooftop_deck' },
      { id: 'pet_friendly' },
      { id: 'exposed_brick' },
      { id: 'in_unit_laundry' },
      { id: 'natural_light' },
    ] as AmenityItem[],
    safetyScore: 7,
    commuteMinutes: 35,
    notes: 'Trendy loft with exposed beams, great natural light, L train nearby.',
    platform: 'Zillow',
    utilitiesMonthly: 150,
    depositMonths: 1,
    brokerFeeMonths: 0,
    roommatesCount: 1,
    aestheticRating: 10,
    isFurnished: false,
    buildingQuality: 7,
  },
  'https://apartments.com/chelsea-manhattan-studio/': {
    url: 'https://apartments.com/chelsea-manhattan-studio/',
    name: 'Chelsea Studio',
    price: 2100,
    location: 'Manhattan, NY',
    neighborhood: 'Chelsea',
    sqft: 420,
    bedrooms: 0,
    bathrooms: 1,
    amenities: [
      { id: 'bike_storage' },
      { id: 'virtual_doorman' },
      { id: 'high_ceilings' },
      { id: 'dishwasher' },
    ] as AmenityItem[],
    safetyScore: 9,
    commuteMinutes: 12,
    notes: 'Small but efficient studio. Prime location near gallery district.',
    platform: 'Apartments.com',
    utilitiesMonthly: 60,
    depositMonths: 1,
    brokerFeeMonths: 1,
    roommatesCount: 0,
    aestheticRating: 7,
    isFurnished: true,
    buildingQuality: 6,
  },
  'https://facebook.com/marketplace/item/nyc-astoria-2br-apt/': {
    url: 'https://facebook.com/marketplace/item/nyc-astoria-2br-apt/',
    name: 'Astoria 2BR',
    price: 3800,
    location: 'Queens, NY',
    neighborhood: 'Astoria',
    sqft: 1050,
    bedrooms: 2,
    bathrooms: 1,
    amenities: [
      { id: 'private_backyard' },
      { id: 'parking_garage' },
      { id: 'pet_friendly' },
      { id: 'storage_unit' },
      { id: 'laundry_in_building' },
    ] as AmenityItem[],
    safetyScore: 7,
    commuteMinutes: 45,
    notes: 'Spacious 2BR with outdoor space. Near N/W train. Vibrant food scene.',
    platform: 'Facebook Marketplace',
    utilitiesMonthly: 200,
    depositMonths: 2,
    brokerFeeMonths: 0,
    roommatesCount: 2,
    aestheticRating: 6,
    isFurnished: false,
    buildingQuality: 7,
  },
  'https://newyork.craigslist.org/mnh/apa/d/midtown-east-1br/': {
    url: 'https://newyork.craigslist.org/mnh/apa/d/midtown-east-1br/',
    name: 'Midtown East 1BR',
    price: 2750,
    location: 'Manhattan, NY',
    neighborhood: 'Midtown East',
    sqft: 550,
    bedrooms: 1,
    bathrooms: 1,
    amenities: [
      { id: 'concierge' },
      { id: 'gym' },
      { id: 'rooftop_deck' },
      { id: 'elevator' },
      { id: 'dishwasher' },
      { id: 'package_room' },
    ] as AmenityItem[],
    safetyScore: 9,
    commuteMinutes: 8,
    notes: 'Full-service building. Short commute. Classic Midtown convenience.',
    platform: 'Craigslist',
    utilitiesMonthly: 50,
    depositMonths: 1,
    brokerFeeMonths: 1,
    roommatesCount: 0,
    aestheticRating: 8,
    isFurnished: false,
    buildingQuality: 9,
  },
};

export const SAMPLE_URLS = Object.keys(SAMPLE_URL_LISTINGS);

// Pre-loaded "NYC Summer 2024" comparison
function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

function makeListing(
  data: Omit<Listing, 'id' | 'addedAt' | 'scores' | 'weightedTotal'>
): Listing {
  return {
    ...data,
    id: makeId(),
    addedAt: new Date().toISOString(),
  };
}

export function getPreloadedComparison(): Comparison {
  const urlEntries = Object.entries(SAMPLE_URL_LISTINGS);
  const listings = [
    makeListing(urlEntries[0][1]),
    makeListing(urlEntries[1][1]),
    makeListing(urlEntries[2][1]),
  ];

  return {
    id: 'preloaded-nyc-2024',
    name: 'NYC Summer 2024',
    listings,
    weights: { ...DEFAULT_WEIGHTS },
    activeWeights: [...INITIAL_ACTIVE_WEIGHTS],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function getMockRecommendation(listingIds: string[]): import('../types').AIRecommendation {
  return {
    rankedListings: listingIds.map((id, i) => ({
      listingId: id,
      rank: i + 1,
      score: Math.round(85 - i * 10 + Math.random() * 5),
      pros: i === 0
        ? ['Best value per sqft', 'Strong safety score', 'Manageable commute']
        : i === 1
        ? ['Largest floor plan', 'Great neighborhood vibe']
        : ['Lowest price point', 'Central location'],
      cons: i === 0
        ? ['Higher monthly cost']
        : i === 1
        ? ['Longer commute', 'Slightly lower safety rating']
        : ['Limited space', 'No doorman'],
    })),
    explanation:
      "Based on your weighting preferences — which heavily favor **price efficiency** and **commute time** — the UWS listing edges out the competition despite its higher rent. Its combination of a short 18-minute commute, strong 8/10 safety rating, and full-service amenities gives it the best overall score once your weights are applied.\n\nThe Williamsburg loft is a compelling runner-up for lifestyle buyers who value space and character over commute time. At 850 sqft for $2,400/mo, it offers the best raw value per dollar, but the 35-minute commute drags its weighted score down significantly given your commute priority.\n\nThe Chelsea studio is budget-friendly and ultra-central, but at 420 sqft it falls short on the square footage axis — worth reconsidering if your priorities shift.",
    keyInsight:
      "💡 If you reduced your commute weight from 7 → 4, the Williamsburg loft would jump to #1 — it has the best price-to-space ratio of all three.",
    generatedAt: new Date().toISOString(),
    isReal: false,
  };
}
