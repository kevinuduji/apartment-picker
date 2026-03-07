import Anthropic from '@anthropic-ai/sdk';
import { Listing, Weights, AIRecommendation, RankedListing, AmenityItem } from '../types';
import { SAMPLE_URL_LISTINGS } from './mockData';
import { generateId } from './storage';
import { migrateStringAmenities, getAmenityLabel } from './amenities';

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;

function getClient(): Anthropic | null {
  if (!API_KEY) return null;
  return new Anthropic({
    apiKey: API_KEY,
    dangerouslyAllowBrowser: true,
  });
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ─────────────────────────────────────────────
//  Listing extraction from URL
// ─────────────────────────────────────────────

export type ExtractionResult =
  | { ok: true; listing: Omit<Listing, 'id' | 'addedAt' | 'scores' | 'weightedTotal'> }
  | { ok: false; error: string };

export async function extractListingFromUrl(url: string): Promise<ExtractionResult> {
  // Check sample URL map first (works even with real API key, for demo purposes)
  const sample = SAMPLE_URL_LISTINGS[url];
  if (sample) {
    await sleep(800); // simulate network
    return { ok: true, listing: sample };
  }

  const client = getClient();
  if (!client) {
    // Mock mode: generate plausible fake data
    await sleep(1200);
    return {
      ok: true,
      listing: generateMockListing(url),
    };
  }

  // Real API call
  try {
    const stream = client.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 1024,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      thinking: { type: 'adaptive' } as any,
      system: `You are a housing data extraction assistant. Given a rental listing URL, extract structured data and return it as valid JSON only — no markdown, no explanation, just raw JSON.`,
      messages: [
        {
          role: 'user',
          content: `Extract rental listing data from this URL: ${url}

Return a JSON object with these exact fields:
{
  "name": "descriptive name like 'Williamsburg 1BR Loft'",
  "price": 2500,
  "location": "Borough/Area, NY",
  "neighborhood": "Neighborhood Name",
  "sqft": 750,
  "bedrooms": 1,
  "bathrooms": 1,
  "amenities": ["list", "of", "amenities"],
  "safetyScore": 7,
  "commuteMinutes": 25,
  "roommatesCount": 0,
  "aestheticRating": 8,
  "isFurnished": true,
  "buildingQuality": 7,
  "notes": "brief notes about the listing",
  "platform": "StreetEasy|Zillow|Apartments.com|etc"
}

If you cannot access the URL or extract data, return:
{"error": "reason why extraction failed"}`,
        },
      ],
    });

    const response = await stream.finalMessage();
    const textBlock = response.content.find(b => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      return { ok: false, error: 'No text response from AI' };
    }

    const text = textBlock.text.trim();
    let data: Record<string, unknown>;

    try {
      // Strip any accidental markdown fences
      const jsonText = text.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
      data = JSON.parse(jsonText);
    } catch {
      return { ok: false, error: 'Could not parse AI response as JSON' };
    }

    if (data.error) {
      return { ok: false, error: String(data.error) };
    }

    return {
      ok: true,
      listing: {
        url,
        name: String(data.name ?? 'Unnamed Listing'),
        price: Number(data.price ?? 0),
        location: String(data.location ?? 'Unknown'),
        neighborhood: String(data.neighborhood ?? 'Unknown'),
        sqft: Number(data.sqft ?? 0),
        bedrooms: Number(data.bedrooms ?? 0),
        bathrooms: Number(data.bathrooms ?? 0),
        amenities: Array.isArray(data.amenities) ? migrateStringAmenities(data.amenities.map(String)) : [],
        safetyScore: Math.min(10, Math.max(1, Number(data.safetyScore ?? 5))),
        commuteMinutes: Number(data.commuteMinutes ?? 30),
        roommatesCount: Number(data.roommatesCount ?? 0),
        aestheticRating: Math.min(10, Math.max(1, Number(data.aestheticRating ?? 7))),
        isFurnished: Boolean(data.isFurnished),
        buildingQuality: Math.min(10, Math.max(1, Number(data.buildingQuality ?? 7))),
        notes: String(data.notes ?? ''),
        platform: String(data.platform ?? 'Unknown'),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

// ─────────────────────────────────────────────
//  AI Recommendation generation
// ─────────────────────────────────────────────

export async function generateAIRecommendation(
  listings: Listing[],
  weights: Weights
): Promise<AIRecommendation> {
  const client = getClient();

  if (!client) {
    await sleep(2200);
    return getMockRecommendationFull(listings, weights);
  }

  // Build listing summary for the prompt
  const listingSummaries = listings
    .map((l, i) => {
      const score = l.weightedTotal ?? 0;
      return `[${i + 1}] "${l.name}" (ID: ${l.id})
  - Rent: $${l.price}/mo | Sqft: ${l.sqft} | ${l.bedrooms}BR/${l.bathrooms}BA
  - Location: ${l.neighborhood}, ${l.location}
  - Commute: ${l.commuteMinutes} min | Safety: ${l.safetyScore}/10
  - Amenities: ${l.amenities.map(a => getAmenityLabel(a.id)).join(', ') || 'none listed'}
  - Personal Rating: ${l.userRating ? `${l.userRating}/5 stars` : 'not rated'}
  - Aesthetic: ${l.aestheticRating}/10 | Bldg Quality: ${l.buildingQuality}/10
  - Roommates: ${l.roommatesCount} | Furnished: ${l.isFurnished ? 'Yes' : 'No'}
  - Centrality Vibe: ${l.centralizedRating ?? 5}/10 | Pop Density: ${l.populationDensity ?? 'N/A'} | Food Spots: ${l.foodSpotsNearby ?? 'N/A'}
  - User Review/Notes: ${l.notes || 'none'}
  - Weighted Score: ${score}/100`;
    })
    .join('\n\n');

  const weightSummary = Object.entries(weights)
    .map(([k, v]) => `${k}: ${v}/10`)
    .join(', ');

  try {
    const stream = client.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 2048,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      thinking: { type: 'adaptive' } as any,
      system: `You are a housing decision consultant. Given apartment listings and user priorities, provide a detailed, actionable recommendation. Return only valid JSON.`,
      messages: [
        {
          role: 'user',
          content: `Analyze these ${listings.length} rental listings and provide a recommendation.

USER PRIORITY WEIGHTS (1-10 scale):
${weightSummary}

LISTINGS:
${listingSummaries}

Return a JSON object with this exact structure:
{
  "rankedListings": [
    {
      "listingId": "exact listing ID from above",
      "rank": 1,
      "score": 87,
      "pros": ["specific pro 1", "specific pro 2"],
      "cons": ["specific con 1"]
    }
  ],
  "explanation": "3-4 paragraph markdown-formatted explanation covering: which listing wins and why, trade-offs between options, how the weights influenced the ranking. Use **bold** for emphasis. Be specific about numbers.",
  "keyInsight": "Single most important insight or trade-off the user should know. Start with an emoji. Max 2 sentences."
}

Order rankedListings from best (rank 1) to worst. Include ALL listings. Be specific and quantitative in your analysis.`,
        },
      ],
    });

    const response = await stream.finalMessage();
    const textBlock = response.content.find(b => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('No text response');
    }

    const jsonText = textBlock.text.trim().replace(/^```json?\n?/, '').replace(/\n?```$/, '');
    const data = JSON.parse(jsonText) as {
      rankedListings: RankedListing[];
      explanation: string;
      keyInsight: string;
    };

    return {
      rankedListings: data.rankedListings,
      explanation: data.explanation,
      keyInsight: data.keyInsight,
      generatedAt: new Date().toISOString(),
      isReal: true,
    };
  } catch (err) {
    console.warn('AI recommendation failed, falling back to mock:', err);
    return getMockRecommendationFull(listings, weights);
  }
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function chatWithAI(
  messages: ChatMessage[],
  listings: Listing[],
  weights: Weights
): Promise<string> {
  const client = getClient();

  if (!client) {
    await sleep(800);
    return "I'm in demo mode right now. Once you add an Anthropic API key, I can have a real conversation with you about these listings! For now, I can see you have " + listings.length + " options plugged in.";
  }

  const listingSummaries = listings
    .map((l, i) => {
      const score = l.weightedTotal ?? 0;
      return `[${i + 1}] "${l.name}" (ID: ${l.id})
  - Rent: $${l.price}/mo | Sqft: ${l.sqft} | ${l.bedrooms}BR/${l.bathrooms}BA
  - Location: ${l.neighborhood}, ${l.location}
  - Commute: ${l.commuteMinutes} min | Safety: ${l.safetyScore}/10
  - Amenities: ${l.amenities.map(a => getAmenityLabel(a.id)).join(', ') || 'none listed'}
  - Aesthetics: ${l.aestheticRating}/10 | Quality: ${l.buildingQuality}/10
  - Centrality Vibe: ${l.centralizedRating ?? 5}/10
  - Score: ${score}/100`;
    })
    .join('\n\n');

  const weightSummary = Object.entries(weights)
    .map(([k, v]) => `${k}: ${v}/10`)
    .join(', ');

  try {
    const response = await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      system: `You are a helpful housing comparison assistant. You help users decide between different apartment listings based on their priorities.
      
CURRENT DATA:
USER PRIORITIES: ${weightSummary}
LISTINGS:
${listingSummaries}

Be concise, insightful, and help the user weigh trade-offs. Use markdown for formatting.`,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
    });

    const textBlock = response.content.find(b => b.type === 'text');
    return textBlock?.type === 'text' ? textBlock.text : "I couldn't generate a response.";
  } catch (err) {
    console.error('Chat failed:', err);
    return "Sorry, I ran into an error while trying to think.";
  }
}

// ─────────────────────────────────────────────
//  Mock helpers
// ─────────────────────────────────────────────

function generateMockListing(url: string): Omit<Listing, 'id' | 'addedAt' | 'scores' | 'weightedTotal'> {
  const platforms = ['StreetEasy', 'Zillow', 'Apartments.com', 'Craigslist', 'Facebook Marketplace'];
  const neighborhoods = ['Williamsburg', 'Astoria', 'Upper East Side', 'Chelsea', 'Park Slope', 'LIC'];
  const n = neighborhoods[Math.floor(Math.random() * neighborhoods.length)];
  const price = 2000 + Math.floor(Math.random() * 3000);
  const sqft = 400 + Math.floor(Math.random() * 800);
  const beds = Math.floor(Math.random() * 3);

  return {
    url,
    name: `${n} ${beds === 0 ? 'Studio' : beds + 'BR'} Apt`,
    price,
    location: n.includes('Astoria') || n.includes('LIC') ? 'Queens, NY' : n.includes('Park Slope') || n.includes('Williamsburg') ? 'Brooklyn, NY' : 'Manhattan, NY',
    neighborhood: n,
    sqft,
    bedrooms: beds,
    bathrooms: beds > 1 ? 1 : 1,
    amenities: ([{ id: 'laundry_in_building' }, { id: 'pet_friendly' }] as AmenityItem[]).filter(() => Math.random() > 0.4),
    safetyScore: 5 + Math.floor(Math.random() * 5),
    commuteMinutes: 10 + Math.floor(Math.random() * 40),
    roommatesCount: Math.floor(Math.random() * 3),
    aestheticRating: 5 + Math.floor(Math.random() * 5),
    isFurnished: Math.random() > 0.7,
    buildingQuality: 5 + Math.floor(Math.random() * 5),
    notes: 'Extracted in demo mode — data is simulated.',
    platform: platforms[Math.floor(Math.random() * platforms.length)],
    utilitiesMonthly: 50 + Math.floor(Math.random() * 150),
    depositMonths: 1,
    brokerFeeMonths: Math.random() > 0.5 ? 1 : 0,
  };
}

function getMockRecommendationFull(listings: Listing[], weights: Weights): AIRecommendation {
  const sorted = [...listings].sort((a, b) => (b.weightedTotal ?? 0) - (a.weightedTotal ?? 0));

  const topWeight = Object.entries(weights).sort(([, a], [, b]) => b - a)[0][0];

  const rankedListings: RankedListing[] = sorted.map((l, i) => ({
    listingId: l.id,
    rank: i + 1,
    score: l.weightedTotal ?? 50,
    pros: i === 0
      ? [`Top overall score (${l.weightedTotal}/100)`, `Strong ${topWeight} performance`]
      : [`Competitive price at $${l.price}/mo`, `${l.sqft} sqft of space`],
    cons: i === 0
      ? l.commuteMinutes > 30 ? [`Longer commute (${l.commuteMinutes} min)`] : [`Higher rent ($${l.price}/mo)`]
      : [`Lower weighted score (${l.weightedTotal}/100)`],
  }));

  const top = sorted[0];
  const weightLabel: Record<string, string> = {
    price: 'affordability',
    commute: 'commute time',
    sqft: 'space',
    safety: 'safety',
    amenities: 'amenities',
    bathrooms: 'bathrooms',
    roommates: 'roommate situation',
    aesthetic: 'visual appeal',
    furnished: 'furnished status',
    quality: 'building quality',
  };

  return {
    rankedListings,
    explanation: `Based on your priorities — where **${weightLabel[topWeight]}** carries the most weight — **${top.name}** emerges as the clear winner with a weighted score of **${top.weightedTotal}/100**.\n\nAt **$${top.price}/month** for **${top.sqft} sqft** in ${top.neighborhood}, it offers a strong balance across your key criteria. The ${top.commuteMinutes}-minute commute and ${top.safetyScore}/10 safety rating further support this recommendation.\n\n${sorted.length > 1 ? `The runner-up, **${sorted[1].name}**, scores ${sorted[1].weightedTotal}/100. It's worth considering if your priorities shift — especially if ${sorted[1].price < top.price ? `the $${top.price - sorted[1].price}/mo savings are meaningful to you` : `the extra ${sorted[1].sqft - top.sqft} sqft is valuable`}.` : ''}\n\nThis analysis is in **demo mode** — connect a real Anthropic API key for deeper, AI-powered insights.`,
    keyInsight: `💡 Your top priority is **${weightLabel[topWeight]}** (weight ${weights[topWeight as keyof Weights]}/10). Try adjusting the weights in the panel to see how rankings shift.`,
    generatedAt: new Date().toISOString(),
    isReal: false,
  };
}

export function isRealMode(): boolean {
  return Boolean(API_KEY);
}

export function getExtractionTip(): string {
  if (!API_KEY) {
    return 'Demo mode: Try a sample URL or add your VITE_ANTHROPIC_API_KEY for real extraction.';
  }
  return 'AI-powered: Claude will extract listing data directly from the URL.';
}

// Re-export for use in components
export { generateId };
