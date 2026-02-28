import type { AmenityItem, AmenityRating } from '../types';

export interface AmenityDef {
  id: string;
  label: string;
}

export interface AmenityCategory {
  id: string;
  label: string;
  amenities: AmenityDef[];
}

export const AMENITY_CATALOG: AmenityCategory[] = [
  {
    id: 'building',
    label: 'Building & Community',
    amenities: [
      { id: 'doorman',             label: 'Doorman' },
      { id: 'virtual_doorman',     label: 'Virtual Doorman' },
      { id: 'concierge',           label: 'Concierge' },
      { id: 'elevator',            label: 'Elevator' },
      { id: 'gym',                 label: 'Fitness Center / Gym' },
      { id: 'pool',                label: 'Swimming Pool' },
      { id: 'rooftop_deck',        label: 'Rooftop Deck' },
      { id: 'lounge',              label: 'Resident Lounge' },
      { id: 'coworking',           label: 'Coworking Space' },
      { id: 'package_room',        label: 'Package Room' },
      { id: 'storage_unit',        label: 'Storage Unit' },
      { id: 'bike_storage',        label: 'Bike Storage' },
      { id: 'laundry_in_building', label: 'Laundry in Building' },
      { id: 'sauna',               label: 'Sauna' },
      { id: 'hot_tub',             label: 'Hot Tub' },
    ],
  },
  {
    id: 'in_unit',
    label: 'In-Unit Features',
    amenities: [
      { id: 'in_unit_laundry',      label: 'Washer/Dryer In-Unit' },
      { id: 'dishwasher',           label: 'Dishwasher' },
      { id: 'microwave',            label: 'Microwave' },
      { id: 'garbage_disposal',     label: 'Garbage Disposal' },
      { id: 'hardwood_floors',      label: 'Hardwood Floors' },
      { id: 'high_ceilings',        label: 'High Ceilings' },
      { id: 'exposed_brick',        label: 'Exposed Brick' },
      { id: 'fireplace',            label: 'Fireplace' },
      { id: 'balcony',              label: 'Private Balcony / Patio' },
      { id: 'central_ac',           label: 'Central A/C' },
      { id: 'window_ac',            label: 'Window A/C' },
      { id: 'stainless_appliances', label: 'Stainless Steel Appliances' },
      { id: 'granite_counters',     label: 'Granite / Quartz Counters' },
      { id: 'walk_in_closet',       label: 'Walk-In Closet' },
      { id: 'smart_home',           label: 'Smart Home Features' },
      { id: 'natural_light',        label: 'Great Natural Light' },
      { id: 'city_view',            label: 'City / Skyline View' },
      { id: 'park_view',            label: 'Park / Garden View' },
      { id: 'water_view',           label: 'Water View' },
    ],
  },
  {
    id: 'parking',
    label: 'Parking & Transport',
    amenities: [
      { id: 'parking_garage',   label: 'Parking Garage' },
      { id: 'street_parking',   label: 'Street Parking (Easy)' },
      { id: 'valet_parking',    label: 'Valet Parking' },
      { id: 'ev_charging',      label: 'EV Charging Station' },
      { id: 'near_subway',      label: 'Near Subway' },
      { id: 'near_bus',         label: 'Near Bus Stop' },
    ],
  },
  {
    id: 'outdoor',
    label: 'Outdoor Space',
    amenities: [
      { id: 'private_backyard',  label: 'Private Backyard' },
      { id: 'shared_courtyard',  label: 'Shared Courtyard' },
      { id: 'patio',             label: 'Patio / Terrace' },
      { id: 'garden',            label: 'Garden' },
      { id: 'bbq_grill',         label: 'BBQ / Grill' },
      { id: 'dog_run',           label: 'Dog Run' },
    ],
  },
  {
    id: 'pets',
    label: 'Pet Policy',
    amenities: [
      { id: 'cats_ok',      label: 'Cats Allowed' },
      { id: 'dogs_ok',      label: 'Dogs Allowed' },
      { id: 'pet_friendly', label: 'Pet Friendly (All)' },
      { id: 'no_pets',      label: 'No Pets' },
    ],
  },
  {
    id: 'utilities',
    label: 'Utilities Included',
    amenities: [
      { id: 'heat_included',      label: 'Heat Included' },
      { id: 'hot_water_included', label: 'Hot Water Included' },
      { id: 'electric_included',  label: 'Electric Included' },
      { id: 'gas_included',       label: 'Gas Included' },
      { id: 'internet_included',  label: 'Internet / WiFi Included' },
      { id: 'cable_included',     label: 'Cable TV Included' },
      { id: 'utilities_all',      label: 'All Utilities Included' },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    amenities: [
      { id: 'key_fob',           label: 'Key Fob Entry' },
      { id: 'intercom',          label: 'Video Intercom' },
      { id: 'security_cameras',  label: 'Security Cameras' },
      { id: 'gated',             label: 'Gated Building' },
      { id: 'smart_lock',        label: 'Smart Lock' },
    ],
  },
];

// Flat id→label lookup
export const AMENITY_LABEL: Record<string, string> = Object.fromEntries(
  AMENITY_CATALOG.flatMap(cat => cat.amenities.map(a => [a.id, a.label]))
);

export function getAmenityLabel(id: string): string {
  return AMENITY_LABEL[id] ?? id.replace(/_/g, ' ');
}

// Rating display config
export const RATING_CONFIG: Record<AmenityRating, { label: string; color: string; bg: string; border: string }> = {
  great: { label: 'Great', color: 'text-green-700',  bg: 'bg-green-100',  border: 'border-green-400' },
  ok:    { label: 'OK',    color: 'text-yellow-700', bg: 'bg-yellow-100', border: 'border-yellow-400' },
  poor:  { label: 'Poor',  color: 'text-red-700',    bg: 'bg-red-100',    border: 'border-red-400' },
};

// ── Migration helper ──────────────────────────────────────────────────────

export function migrateStringAmenities(raw: string[]): AmenityItem[] {
  return raw.map(str => {
    // Normalize the string to snake_case for matching
    const normalized = str.toLowerCase().replace(/[\s/\-]+/g, '_').replace(/[^a-z0-9_]/g, '');
    // Direct ID match
    if (AMENITY_LABEL[normalized]) return { id: normalized };
    // Fuzzy: find a known amenity whose label contains the raw string
    const allAmenities = AMENITY_CATALOG.flatMap(c => c.amenities);
    const match = allAmenities.find(a =>
      a.label.toLowerCase().includes(str.toLowerCase()) ||
      str.toLowerCase().includes(a.id.replace(/_/g, ' '))
    );
    if (match) return { id: match.id };
    // Unrecognized: store as custom id (preserves data)
    return { id: normalized || str.replace(/\s+/g, '_') };
  });
}
