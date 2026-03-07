import React, { useState, useMemo } from "react";
import {
  X,
  Search,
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
import { AmenityItem, AmenityRating } from "../types";
import {
  AMENITY_CATALOG,
  getAmenityLabel,
  RATING_CONFIG,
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

interface AmenitiesPickerProps {
  selected: AmenityItem[];
  onChange: (items: AmenityItem[]) => void;
  onClose: () => void;
}

export default function AmenitiesPicker({
  selected,
  onChange,
  onClose,
}: AmenitiesPickerProps) {
  const [draft, setDraft] = useState<AmenityItem[]>(selected);
  const [search, setSearch] = useState("");

  const selectedMap = useMemo(() => {
    const m = new Map<string, AmenityItem>();
    draft.forEach((a) => m.set(a.id, a));
    return m;
  }, [draft]);

  const filteredCatalog = useMemo(() => {
    if (!search.trim()) return AMENITY_CATALOG;
    const q = search.toLowerCase();
    return AMENITY_CATALOG.map((cat) => ({
      ...cat,
      amenities: cat.amenities.filter(
        (a) => a.label.toLowerCase().includes(q) || a.id.includes(q),
      ),
    })).filter((cat) => cat.amenities.length > 0);
  }, [search]);

  function toggleItem(id: string) {
    setDraft((prev) => {
      if (prev.some((a) => a.id === id)) {
        return prev.filter((a) => a.id !== id);
      }
      return [...prev, { id }];
    });
  }

  function setRating(id: string, rating: AmenityRating) {
    setDraft((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        // clicking same rating clears it
        return a.rating === rating ? { id } : { id, rating };
      }),
    );
  }

  function handleDone() {
    onChange(draft);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[80vh] overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Apartment Amenities
            </h2>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Select and rate features
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3 bg-white border-b border-slate-100">
          <div className="relative group">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
            />
            <input
              type="text"
              placeholder="Quick search amenities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
        </div>

        {/* Scrollable category grid */}
        <div className="overflow-y-auto flex-1 px-6 py-4 bg-white space-y-6">
          {filteredCatalog.map((cat) => (
            <div key={cat.id}>
              <div className="flex items-center gap-2 mb-3">
                <div className="h-1 w-1 rounded-full bg-blue-500" />
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {cat.label}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {cat.amenities.map((amenity) => {
                  const item = selectedMap.get(amenity.id);
                  const isSelected = Boolean(item);
                  const Icon = amenity.icon ? ICON_MAP[amenity.icon] : null;

                  let tileClass =
                    "group relative flex flex-col border rounded-xl p-2.5 transition-all cursor-pointer select-none";

                  if (isSelected) {
                    if (item?.rating) {
                      const r = item.rating;
                      if (r === "great")
                        tileClass +=
                          " bg-emerald-50 border-emerald-200 ring-1 ring-emerald-500/20";
                      else if (r === "ok")
                        tileClass +=
                          " bg-amber-50 border-amber-200 ring-1 ring-amber-500/20";
                      else
                        tileClass +=
                          " bg-rose-50 border-rose-200 ring-1 ring-rose-500/20";
                    } else {
                      tileClass +=
                        " bg-blue-50 border-blue-200 ring-1 ring-blue-500/20";
                    }
                  } else {
                    tileClass +=
                      " bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm";
                  }

                  return (
                    <div key={amenity.id} className="flex flex-col gap-1.5">
                      <div
                        onClick={() => toggleItem(amenity.id)}
                        className={tileClass}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`p-1.5 rounded-lg transition-colors ${
                              isSelected
                                ? item?.rating === "great"
                                  ? "bg-emerald-100 text-emerald-600"
                                  : item?.rating === "ok"
                                    ? "bg-amber-100 text-amber-600"
                                    : item?.rating === "poor"
                                      ? "bg-rose-100 text-rose-600"
                                      : "bg-blue-100 text-blue-600"
                                : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                            }`}
                          >
                            {Icon ? (
                              <Icon size={14} />
                            ) : (
                              <div className="w-3.5 h-3.5" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-[11px] font-semibold truncate ${
                                isSelected ? "text-slate-900" : "text-slate-600"
                              }`}
                            >
                              {amenity.label}
                            </p>
                          </div>

                          {isSelected && (
                            <div
                              className={`flex items-center justify-center w-4 h-4 rounded-full ${
                                item?.rating === "great"
                                  ? "bg-emerald-500"
                                  : item?.rating === "ok"
                                    ? "bg-amber-500"
                                    : item?.rating === "poor"
                                      ? "bg-rose-500"
                                      : "bg-blue-500"
                              }`}
                            >
                              <CheckCircle2 size={10} className="text-white" />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Rating buttons — only shown when selected */}
                      {isSelected && (
                        <div className="flex gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
                          {(["great", "ok", "poor"] as AmenityRating[]).map(
                            (r) => {
                              const cfg = RATING_CONFIG[r];
                              const active = item?.rating === r;

                              let ratingBtnClass =
                                "flex-1 text-[9px] font-bold py-1 rounded-lg border transition-all text-center ";
                              if (active) {
                                if (r === "great")
                                  ratingBtnClass +=
                                    "bg-emerald-500 border-emerald-500 text-white shadow-sm";
                                else if (r === "ok")
                                  ratingBtnClass +=
                                    "bg-amber-500 border-amber-500 text-white shadow-sm";
                                else
                                  ratingBtnClass +=
                                    "bg-rose-500 border-rose-500 text-white shadow-sm";
                              } else {
                                ratingBtnClass +=
                                  "bg-white border-slate-200 text-slate-400 hover:border-slate-300";
                              }

                              return (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setRating(amenity.id, r)}
                                  className={ratingBtnClass}
                                >
                                  {cfg.label}
                                </button>
                              );
                            },
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {filteredCatalog.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="p-3 bg-slate-50 rounded-full mb-2 text-slate-300">
                <Search size={24} />
              </div>
              <p className="text-xs font-medium text-slate-600">
                No amenities found
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-8 py-3 border-t border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2">
            <div className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-[9px] font-bold uppercase tracking-tight">
              {draft.length} Selected
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-200/50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleDone}
              className="px-5 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all active:scale-95"
            >
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
