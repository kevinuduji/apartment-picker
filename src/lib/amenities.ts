import type { AmenityItem, AmenityRating } from '../types';

export interface AmenityDef {
  id: string;
  label: string;
  icon?: string;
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
      { id: 'doorman',             label: 'Doorman', icon: 'UserCheck' },
      { id: 'virtual_doorman',     label: 'Virtual Doorman', icon: 'ShieldCheck' },
      { id: 'concierge',           label: 'Concierge', icon: 'ConciergeBell' },
      { id: 'elevator',            label: 'Elevator', icon: 'ArrowUpDown' },
      { id: 'gym',                 label: 'Fitness Center / Gym', icon: 'Dumbbell' },
      { id: 'pool',                label: 'Swimming Pool', icon: 'Waves' },
      { id: 'rooftop_deck',        label: 'Rooftop Deck', icon: 'Mountain' },
      { id: 'lounge',              label: 'Resident Lounge', icon: 'Coffee' },
      { id: 'coworking',           label: 'Coworking Space', icon: 'Laptop' },
      { id: 'package_room',        label: 'Package Room', icon: 'Package' },
      { id: 'storage_unit',        label: 'Storage Unit', icon: 'Archive' },
      { id: 'bike_storage',        label: 'Bike Storage', icon: 'Bike' },
      { id: 'laundry_in_building', label: 'Laundry in Building', icon: 'WashingMachine' },
      { id: 'sauna',               label: 'Sauna', icon: 'Thermometer' },
      { id: 'hot_tub',             label: 'Hot Tub', icon: 'Bath' },
    ],
  },
  {
    id: 'in_unit',
    label: 'In-Unit Features',
    amenities: [
      { id: 'in_unit_laundry',      label: 'Washer/Dryer In-Unit', icon: 'WashingMachine' },
      { id: 'dishwasher',           label: 'Dishwasher', icon: 'Utensils' },
      { id: 'microwave',            label: 'Microwave', icon: 'Zap' },
      { id: 'garbage_disposal',     label: 'Garbage Disposal', icon: 'Trash2' },
      { id: 'hardwood_floors',      label: 'Hardwood Floors', icon: 'Layers' },
      { id: 'high_ceilings',        label: 'High Ceilings', icon: 'Maximize2' },
      { id: 'exposed_brick',        label: 'Exposed Brick', icon: 'Grid' },
      { id: 'fireplace',            label: 'Fireplace', icon: 'Flame' },
      { id: 'balcony',              label: 'Private Balcony / Patio', icon: 'Sun' },
      { id: 'central_ac',           label: 'Central A/C', icon: 'Wind' },
      { id: 'window_ac',            label: 'Window A/C', icon: 'Box' },
      { id: 'stainless_appliances', label: 'Stainless Steel Appliances', icon: 'Sparkles' },
      { id: 'granite_counters',     label: 'Granite / Quartz Counters', icon: 'Gem' },
      { id: 'walk_in_closet',       label: 'Walk-In Closet', icon: 'DoorOpen' },
      { id: 'smart_home',           label: 'Smart Home Features', icon: 'Home' },
      { id: 'natural_light',        label: 'Great Natural Light', icon: 'Sun' },
      { id: 'city_view',            label: 'City / Skyline View', icon: 'Building2' },
      { id: 'park_view',            label: 'Park / Garden View', icon: 'Trees' },
      { id: 'water_view',           label: 'Water View', icon: 'Waves' },
    ],
  },
  {
    id: 'parking',
    label: 'Parking & Transport',
    amenities: [
      { id: 'parking_garage',   label: 'Parking Garage', icon: 'Car' },
      { id: 'street_parking',   label: 'Street Parking (Easy)', icon: 'Navigation' },
      { id: 'valet_parking',    label: 'Valet Parking', icon: 'Key' },
      { id: 'ev_charging',      label: 'EV Charging Station', icon: 'BatteryCharging' },
      { id: 'near_subway',      label: 'Near Subway', icon: 'TrainFront' },
      { id: 'near_bus',         label: 'Near Bus Stop', icon: 'Bus' },
    ],
  },
  {
    id: 'outdoor',
    label: 'Outdoor Space',
    amenities: [
      { id: 'private_backyard',  label: 'Private Backyard', icon: 'Trees' },
      { id: 'shared_courtyard',  label: 'Shared Courtyard', icon: 'Users' },
      { id: 'patio',             label: 'Patio / Terrace', icon: 'Sun' },
      { id: 'garden',            label: 'Garden', icon: 'Flower2' },
      { id: 'bbq_grill',         label: 'BBQ / Grill', icon: 'Flame' },
      { id: 'dog_run',           label: 'Dog Run', icon: 'Dog' },
    ],
  },
  {
    id: 'pets',
    label: 'Pet Policy',
    amenities: [
      { id: 'cats_ok',      label: 'Cats Allowed', icon: 'Cat' },
      { id: 'dogs_ok',      label: 'Dogs Allowed', icon: 'Dog' },
      { id: 'pet_friendly', label: 'Pet Friendly (All)', icon: 'Heart' },
      { id: 'no_pets',      label: 'No Pets', icon: 'Ban' },
    ],
  },
  {
    id: 'utilities',
    label: 'Utilities Included',
    amenities: [
      { id: 'heat_included',      label: 'Heat Included', icon: 'ThermometerSun' },
      { id: 'hot_water_included', label: 'Hot Water Included', icon: 'Droplets' },
      { id: 'electric_included',  label: 'Electric Included', icon: 'Zap' },
      { id: 'gas_included',       label: 'Gas Included', icon: 'Flame' },
      { id: 'internet_included',  label: 'Internet / WiFi Included', icon: 'Wifi' },
      { id: 'cable_included',     label: 'Cable TV Included', icon: 'Tv' },
      { id: 'utilities_all',      label: 'All Utilities Included', icon: 'CheckCircle2' },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    amenities: [
      { id: 'key_fob',           label: 'Key Fob Entry', icon: 'KeyRound' },
      { id: 'intercom',          label: 'Video Intercom', icon: 'Video' },
      { id: 'security_cameras',  label: 'Security Cameras', icon: 'Camera' },
      { id: 'gated',             label: 'Gated Building', icon: 'Lock' },
      { id: 'smart_lock',        label: 'Smart Lock', icon: 'Smartphone' },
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
