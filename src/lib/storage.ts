import type { Comparison, Listing, AmenityItem, User, Destination } from '../types';
import { migrateStringAmenities } from './amenities';

const COMPARISONS_KEY = 'nestiq_comparisons';
const USER_KEY = 'nestiq_user';

// ── Migration ──────────────────────────────────────────────────────────────

function migrateListing(l: Listing): Listing {
  const raw = l.amenities as unknown as (string | AmenityItem)[];
  // Detect old string[] format: if any element is a plain string, migrate all
  if (raw.length > 0 && typeof raw[0] === 'string') {
    return { ...l, amenities: migrateStringAmenities(raw as string[]) };
  }
  // Already new format — filter to valid shape just in case
  return {
    ...l,
    amenities: raw.filter(
      (a): a is AmenityItem => typeof a === 'object' && a !== null && 'id' in a
    ),
  };
}

function migrateComparison(c: Comparison): Comparison {
  const migrated: Comparison = { ...c, listings: c.listings.map(migrateListing) };
  if (migrated.destinations) {
    migrated.destinations = migrated.destinations.filter(
      (d): d is Destination =>
        typeof d === 'object' && d !== null &&
        typeof (d as Destination).id === 'string' &&
        typeof (d as Destination).geocodeStatus === 'string'
    );
  }
  return migrated;
}

// ── Public API ─────────────────────────────────────────────────────────────

export function saveComparisons(comparisons: Comparison[]): void {
  try {
    localStorage.setItem(COMPARISONS_KEY, JSON.stringify(comparisons));
  } catch (e) {
    console.warn('Failed to save comparisons:', e);
  }
}

export function loadComparisons(): Comparison[] {
  try {
    const raw = localStorage.getItem(COMPARISONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Comparison[];
    return parsed.map(migrateComparison);
  } catch (e) {
    console.warn('Failed to load comparisons:', e);
    return [];
  }
}

export function saveUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function clearUser(): void {
  localStorage.removeItem(USER_KEY);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
