import { useState, useRef, useEffect, useCallback } from "react";
import {
  MapPin,
  Plus,
  X,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Search,
} from "lucide-react";
import type { Destination, Listing } from "../types";
import type { PlaceSuggestion } from "../lib/geocoding";
import {
  geocodeAddress,
  geocodeListing,
  recomputeAllDistances,
  formatDistance,
  searchPlaces,
  getComparisonBias,
} from "../lib/geocoding";
import { generateId } from "../lib/storage";

interface DestinationPanelProps {
  listings: Listing[];
  destinations: Destination[];
  onUpdate: (destinations: Destination[], listings?: Listing[]) => void;
}

const LABEL_PRESETS = ["Work", "School", "Gym", "Grocery", "Family"];

const DEST_COLORS = [
  "bg-violet-100 text-violet-700",
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
];

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function DestinationPanel({
  listings,
  destinations,
  onUpdate,
}: DestinationPanelProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [geocodingListings, setGeocodingListings] = useState(false);

  // Autocomplete state
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const debouncedAddress = useDebounce(newAddress, 350);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Always-current refs so async callbacks don't use stale prop snapshots
  const destinationsRef = useRef(destinations);
  const listingsRef = useRef(listings);
  useEffect(() => {
    destinationsRef.current = destinations;
  }, [destinations]);
  useEffect(() => {
    listingsRef.current = listings;
  }, [listings]);

  // Fetch suggestions when debounced address changes
  useEffect(() => {
    if (debouncedAddress.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    // Don't search if user already picked a suggestion (coords are set)
    if (selectedCoords) return;

    let cancelled = false;
    setSearching(true);
    const bias = getComparisonBias(listings, destinations);
    searchPlaces(debouncedAddress, bias).then((results) => {
      if (!cancelled) {
        setSuggestions(results);
        setShowSuggestions(results.length > 0);
        setSearching(false);
        setHighlightedIdx(-1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [debouncedAddress]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function handleAddressChange(value: string) {
    setNewAddress(value);
    setSelectedCoords(null); // user is typing again, clear selected coords
  }

  function handleSelectSuggestion(suggestion: PlaceSuggestion) {
    setNewAddress(suggestion.displayName);
    setSelectedCoords(suggestion.coords);
    setSuggestions([]);
    setShowSuggestions(false);
    inputRef.current?.blur();
  }

  function handleAddressKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions) {
      if (e.key === "Enter") handleAddDestination();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIdx >= 0) {
        handleSelectSuggestion(suggestions[highlightedIdx]);
      } else {
        setShowSuggestions(false);
        handleAddDestination();
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  }

  async function geocodeListingsSequentially(
    currentDests: Destination[],
    toGeocode: Listing[],
  ) {
    setGeocodingListings(true);
    const results = [...listingsRef.current];
    for (let i = 0; i < toGeocode.length; i++) {
      const listing = toGeocode[i];
      const idx = results.findIndex((l) => l.id === listing.id);
      if (idx !== -1 && results[idx].coords) continue;

      const coords = await geocodeListing(listing);
      if (idx !== -1) {
        results[idx] = { ...results[idx], coords: coords ?? undefined };
      }

      // Update intermediate results so user sees progress
      onUpdate(currentDests, recomputeAllDistances(results, currentDests));

      if (i < toGeocode.length - 1) {
        await new Promise((r) => setTimeout(r, 1100));
      }
    }
    setGeocodingListings(false);
  }

  async function handleAddDestination() {
    const label = newLabel.trim() || "Place";
    const address = newAddress.trim();
    if (!address) return;

    const id = generateId();

    if (selectedCoords) {
      const resolved: Destination = {
        id,
        label,
        address,
        coords: selectedCoords,
        geocodeStatus: "ok",
      };
      const nextDests = [...destinationsRef.current, resolved];

      // Update both immediately
      onUpdate(
        nextDests,
        recomputeAllDistances(listingsRef.current, nextDests),
      );

      partialResetForm();

      const needsGeocode = listingsRef.current.filter((l) => !l.coords);
      if (needsGeocode.length > 0) {
        await geocodeListingsSequentially(nextDests, needsGeocode);
      }
      return;
    }

    const pending: Destination = {
      id,
      label,
      address,
      geocodeStatus: "loading",
    };
    const withPending = [...destinationsRef.current, pending];
    onUpdate(
      withPending,
      recomputeAllDistances(listingsRef.current, withPending),
    );

    partialResetForm();

    const coords = await geocodeAddress(address);
    const resolved: Destination = coords
      ? { ...pending, coords, geocodeStatus: "ok" }
      : {
          ...pending,
          geocodeStatus: "error",
          geocodeError: "Could not find this location",
        };

    const afterResolve = destinationsRef.current.map((d) =>
      d.id === id ? resolved : d,
    );
    onUpdate(
      afterResolve,
      recomputeAllDistances(listingsRef.current, afterResolve),
    );

    const needsGeocode = listingsRef.current.filter((l) => !l.coords);
    if (needsGeocode.length > 0) {
      await geocodeListingsSequentially(afterResolve, needsGeocode);
    }
  }

  function partialResetForm() {
    setNewLabel("");
    setNewAddress("");
    setSelectedCoords(null);
    setSuggestions([]);
    setShowSuggestions(false);
    // Note: NOT closing the form so they can add another
  }

  function resetForm() {
    partialResetForm();
    setShowAddForm(false);
  }

  async function handleRetry(destId: string) {
    const dest = destinationsRef.current.find((d) => d.id === destId);
    if (!dest) return;

    const loading = {
      ...dest,
      geocodeStatus: "loading" as const,
      geocodeError: undefined,
    };
    const withLoading = destinationsRef.current.map((d) =>
      d.id === destId ? loading : d,
    );
    onUpdate(
      withLoading,
      recomputeAllDistances(listingsRef.current, withLoading),
    );

    const coords = await geocodeAddress(dest.address);
    const resolved: Destination = coords
      ? { ...loading, coords, geocodeStatus: "ok" }
      : {
          ...loading,
          geocodeStatus: "error",
          geocodeError: "Could not find this location",
        };

    const afterResolve = destinationsRef.current.map((d) =>
      d.id === destId ? resolved : d,
    );
    onUpdate(
      afterResolve,
      recomputeAllDistances(listingsRef.current, afterResolve),
    );
  }

  function handleRemove(destId: string) {
    const remaining = destinationsRef.current.filter((d) => d.id !== destId);
    onUpdate(remaining, recomputeAllDistances(listingsRef.current, remaining));
  }

  const resolvedDests = destinations.filter((d) => d.geocodeStatus === "ok");
  const listingsWithCoords = listings.filter((l) => l.coords);
  const showTable = resolvedDests.length > 0 && listingsWithCoords.length > 0;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <MapPin size={14} className="text-gray-500" />
          <span className="text-sm font-semibold text-gray-800">
            Destinations
          </span>
        </div>
        <button
          onClick={() => {
            setShowAddForm(true);
            setNewLabel("");
            setNewAddress("");
            setSelectedCoords(null);
          }}
          className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium"
        >
          <Plus size={12} /> Add
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Add form */}
        {showAddForm && (
          <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 space-y-3">
            {/* Label presets */}
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-semibold mb-1.5">
                Quick label
              </p>
              <div className="flex flex-wrap gap-1.5">
                {LABEL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setNewLabel(preset)}
                    className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                      newLabel === preset
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] text-gray-500 uppercase font-semibold">
                Label
              </label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Work, Gym…"
                className="mt-1 w-full text-sm border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Address input with autocomplete */}
            <div>
              <label className="text-[10px] text-gray-500 uppercase font-semibold">
                Address or place name
              </label>
              <div ref={dropdownRef} className="relative mt-1">
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={newAddress}
                    onChange={(e) => handleAddressChange(e.target.value)}
                    onKeyDown={handleAddressKeyDown}
                    onFocus={() =>
                      suggestions.length > 0 && setShowSuggestions(true)
                    }
                    placeholder="e.g. Times Square, New York"
                    className="w-full text-sm border border-gray-200 rounded-md pl-2.5 pr-8 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoComplete="off"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                    {searching ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : selectedCoords ? (
                      <CheckCircle2 size={13} className="text-emerald-500" />
                    ) : (
                      <Search size={13} />
                    )}
                  </div>
                </div>

                {/* Autocomplete dropdown */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                    {suggestions.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectSuggestion(s);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-start gap-2 transition-colors ${
                          highlightedIdx === idx
                            ? "bg-indigo-50"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <MapPin
                          size={12}
                          className="text-gray-400 shrink-0 mt-0.5"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-800 truncate">
                            {s.shortName}
                          </p>
                          <p className="text-[10px] text-gray-400 truncate">
                            {s.displayName}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Picked location confirmation */}
              {selectedCoords && (
                <p className="mt-1 text-[10px] text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 size={10} /> Location selected from map
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleAddDestination}
                disabled={!newAddress.trim()}
                className="flex-[2] bg-indigo-600 text-white text-xs font-medium py-1.5 rounded-md hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Add
              </button>
              <button
                onClick={resetForm}
                className="flex-1 px-3 text-xs text-indigo-600 hover:bg-indigo-50 font-medium border border-indigo-200 rounded-md transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Empty state */}
        {destinations.length === 0 && !showAddForm && (
          <div className="text-center py-8">
            <MapPin size={24} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-500">No destinations yet</p>
            <p className="text-xs text-gray-400 mt-1">
              Add your workplace, school, or other places you frequent to see
              how far each apartment is.
            </p>
          </div>
        )}

        {/* Destination list */}
        {destinations.length > 0 && (
          <div className="space-y-2">
            {destinations.map((dest, i) => (
              <div
                key={dest.id}
                className="bg-white border border-gray-200 rounded-lg p-2.5 flex items-start gap-2.5"
              >
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 mt-0.5 ${DEST_COLORS[i % DEST_COLORS.length]}`}
                >
                  {dest.label}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-700 truncate">
                    {dest.address}
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    {dest.geocodeStatus === "loading" && (
                      <>
                        <Loader2
                          size={10}
                          className="animate-spin text-gray-400"
                        />
                        <span className="text-[10px] text-gray-400">
                          Locating…
                        </span>
                      </>
                    )}
                    {dest.geocodeStatus === "ok" && (
                      <>
                        <CheckCircle2 size={10} className="text-emerald-500" />
                        <span className="text-[10px] text-emerald-600">
                          Located
                        </span>
                      </>
                    )}
                    {dest.geocodeStatus === "error" && (
                      <>
                        <AlertCircle size={10} className="text-red-500" />
                        <span className="text-[10px] text-red-500">
                          {dest.geocodeError}
                        </span>
                        <button
                          onClick={() => handleRetry(dest.id)}
                          className="ml-1 text-[10px] text-indigo-500 hover:text-indigo-700 flex items-center gap-0.5"
                        >
                          <RotateCcw size={9} /> Retry
                        </button>
                      </>
                    )}
                    {dest.geocodeStatus === "idle" && (
                      <span className="text-[10px] text-gray-400">
                        Not geocoded
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleRemove(dest.id)}
                  className="text-gray-400 hover:text-gray-600 shrink-0"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Geocoding listings indicator */}
        {geocodingListings && (
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-blue-50 rounded-lg px-3 py-2">
            <Loader2 size={12} className="animate-spin text-blue-500" />
            <span>Locating apartments… (this may take a moment)</span>
          </div>
        )}

        {/* Distance table */}
        {showTable && (
          <div>
            <p className="text-[10px] text-gray-500 uppercase font-semibold mb-2">
              Straight-line distances
            </p>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-2.5 py-2 font-medium text-gray-600 text-[10px]">
                      Apartment
                    </th>
                    {resolvedDests.map((dest) => (
                      <th
                        key={dest.id}
                        className="px-2.5 py-2 font-medium text-[10px]"
                      >
                        <span
                          className={`px-1.5 py-0.5 rounded-full ${DEST_COLORS[destinations.indexOf(dest) % DEST_COLORS.length]}`}
                        >
                          {dest.label}
                        </span>
                      </th>
                    ))}
                    {resolvedDests.length > 1 && (
                      <th className="px-2.5 py-2 font-medium text-gray-600 text-[10px]">
                        Avg
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {listings.map((listing) => (
                    <tr
                      key={listing.id}
                      className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                    >
                      <td className="px-2.5 py-2 text-gray-700 font-medium truncate max-w-[100px]">
                        {listing.name}
                      </td>
                      {resolvedDests.map((dest) => {
                        const km = listing.distanceData?.distances[dest.id];
                        return (
                          <td
                            key={dest.id}
                            className="px-2.5 py-2 text-center text-gray-600"
                          >
                            {!listing.coords ? (
                              <span className="text-gray-300">…</span>
                            ) : km !== undefined ? (
                              formatDistance(km)
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </td>
                        );
                      })}
                      {resolvedDests.length > 1 && (
                        <td className="px-2.5 py-2 text-center font-medium text-gray-700">
                          {listing.distanceData?.avgKm !== undefined ? (
                            formatDistance(listing.distanceData.avgKm)
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-gray-400 mt-1.5">
              As-the-crow-flies distance (straight line)
            </p>
          </div>
        )}

        {resolvedDests.length > 0 &&
          listingsWithCoords.length === 0 &&
          !geocodingListings && (
            <div className="text-xs text-gray-500 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Apartments are being located in the background.
            </div>
          )}
      </div>
    </div>
  );
}
