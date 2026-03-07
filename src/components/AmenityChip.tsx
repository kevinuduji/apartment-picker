import React from "react";
import {
  X,
  UserCheck,
  ShieldCheck,
  ConciergeBell,
  ArrowUpDown,
  Dumbbell,
  Waves,
  Mountain,
  Coffee,
  Laptop,
  Package,
  Archive,
  Bike,
  WashingMachine,
  Thermometer,
  Bath,
  Utensils,
  Zap,
  Trash2,
  Layers,
  Maximize2,
  Grid,
  Flame,
  Sun,
  Wind,
  Box,
  Sparkles,
  Gem,
  DoorOpen,
  Home,
  Building2,
  Trees,
  Car,
  Navigation,
  Key,
  BatteryCharging,
  TrainFront,
  Bus,
  Users,
  Flower2,
  Dog,
  Cat,
  Heart,
  Ban,
  ThermometerSun,
  Droplets,
  Wifi,
  Tv,
  CheckCircle2,
  KeyRound,
  Video,
  Camera,
  Lock,
  Smartphone,
} from "lucide-react";
import { AmenityItem } from "../types";
import {
  getAmenityLabel,
  RATING_CONFIG,
  AMENITY_CATALOG,
} from "../lib/amenities";

// Icon Map for dynamic rendering
const ICON_MAP: Record<string, any> = {
  UserCheck,
  ShieldCheck,
  ConciergeBell,
  ArrowUpDown,
  Dumbbell,
  Waves,
  Mountain,
  Coffee,
  Laptop,
  Package,
  Archive,
  Bike,
  WashingMachine,
  Thermometer,
  Bath,
  Utensils,
  Zap,
  Trash2,
  Layers,
  Maximize2,
  Grid,
  Flame,
  Sun,
  Wind,
  Box,
  Sparkles,
  Gem,
  DoorOpen,
  Home,
  Building2,
  Trees,
  Car,
  Navigation,
  Key,
  BatteryCharging,
  TrainFront,
  Bus,
  Users,
  Flower2,
  Dog,
  Cat,
  Heart,
  Ban,
  ThermometerSun,
  Droplets,
  Wifi,
  Tv,
  CheckCircle2,
  KeyRound,
  Video,
  Camera,
  Lock,
  Smartphone,
};

interface AmenityChipProps {
  item: AmenityItem;
  compact?: boolean; // show only first word of label (for table cells)
  onRemove?: () => void;
}

export default function AmenityChip({
  item,
  compact = false,
  onRemove,
}: AmenityChipProps) {
  const label = getAmenityLabel(item.id);
  const displayLabel = compact ? label.split(/[\s/]/)[0] : label;

  // Find icon
  const amenityDef = AMENITY_CATALOG.flatMap((c) => c.amenities).find(
    (a) => a.id === item.id,
  );
  const Icon = amenityDef?.icon ? ICON_MAP[amenityDef.icon] : null;

  let bg = "bg-slate-100";
  let text = "text-slate-600";
  let border = "border-slate-200";
  let suffix = "";

  if (item.rating && RATING_CONFIG[item.rating]) {
    const cfg = RATING_CONFIG[item.rating];
    bg = cfg.bg;
    text = cfg.color;
    border = cfg.border;
    suffix = ` · ${cfg.label}`;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors ${bg} ${text} ${border} whitespace-nowrap group`}
    >
      {Icon && (
        <Icon
          size={12}
          className="opacity-70 group-hover:opacity-100 transition-opacity"
        />
      )}
      <span className="leading-tight">
        {displayLabel}
        {!compact && suffix}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 p-0.5 hover:bg-black/5 rounded-full transition-colors"
          aria-label={`Remove ${label}`}
        >
          <X size={10} />
        </button>
      )}
    </span>
  );
}
