import React, { useState } from "react";
import {
  X,
  Link,
  PenLine,
  Loader2,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import { Listing, Weights, AmenityItem } from "../types";
import { extractListingFromUrl, getExtractionTip } from "../lib/claude";
import { generateId } from "../lib/storage";
import { computeScores } from "../lib/scoring";
import { fetchNearbyData } from "../lib/geocoding";
import AmenityChip from "./AmenityChip";
import AmenitiesPicker from "./AmenitiesPicker";

interface AddListingModalProps {
  onClose: () => void;
  onAdd: (listing: Listing) => void;
  weights: Weights;
}

const SAMPLE_URLS = [
  "https://streeteasy.com/listing/upper-west-side-3br",
  "https://zillow.com/homes/williamsburg-1br",
  "https://apartments.com/chelsea-studio",
  "https://facebook.com/marketplace/item/astoria-2br",
  "https://craigslist.org/nyc/apa/midtown-furnished-1br",
];

const BOROUGHS = [
  "Manhattan, NY",
  "Brooklyn, NY",
  "Queens, NY",
  "Bronx, NY",
  "Staten Island, NY",
];

export default function AddListingModal({
  onClose,
  onAdd,
  weights,
}: AddListingModalProps) {
  const [tab, setTab] = useState<"url" | "manual">("url");

  // URL tab state
  const [url, setUrl] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState("");

  // Manual tab state
  const [manual, setManual] = useState({
    name: "",
    url: "",
    price: "",
    location: "Manhattan, NY",
    neighborhood: "",
    sqft: "",
    bedrooms: "1",
    bathrooms: "1",
    amenities: [] as AmenityItem[],
    safetyScore: "7",
    commuteMinutes: "25",
    notes: "",
    platform: "StreetEasy",
    // Financial fields
    utilitiesMonthly: "",
    depositMonths: "1",
    brokerFeeMonths: "0",
    startDate: "",
    endDate: "",
    userRating: 0,
    roommatesCount: "0",
    aestheticRating: "7",
    isFurnished: false,
    buildingQuality: "7",
    centralizedRating: "5",
    foodSpotsNearby: "",
    funLocationsNearby: "",
    populationDensity: "",
  });
  const [isFetchingNearby, setIsFetchingNearby] = useState(false);
  const [manualError, setManualError] = useState("");
  const [showPicker, setShowPicker] = useState(false);

  async function handleFetchNearby() {
    setIsFetchingNearby(true);
    try {
      const addr = manual.neighborhood || manual.location;
      const data = await fetchNearbyData(addr);
      setManual((prev) => ({
        ...prev,
        centralizedRating: String(data.centralizedRating),
        foodSpotsNearby: String(data.foodSpotsNearby),
        funLocationsNearby: String(data.funLocationsNearby),
        populationDensity: String(data.populationDensity),
      }));
    } finally {
      setIsFetchingNearby(false);
    }
  }

  async function handleExtract() {
    if (!url.trim()) return;
    setIsExtracting(true);
    setExtractError("");
    try {
      const result = await extractListingFromUrl(url.trim());
      if (!result.ok) {
        setExtractError(result.error);
        return;
      }
      const base: Listing = {
        ...result.listing,
        id: generateId(),
        addedAt: new Date().toISOString(),
      };
      const [withScores] = computeScores([base], weights);
      onAdd(withScores);
      onClose();
    } catch (err) {
      setExtractError("Something went wrong. Try again or add manually.");
    } finally {
      setIsExtracting(false);
    }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manual.name.trim()) {
      setManualError("Name is required");
      return;
    }
    if (
      !manual.price ||
      isNaN(Number(manual.price)) ||
      Number(manual.price) <= 0
    ) {
      setManualError("Enter a valid monthly price");
      return;
    }
    setManualError("");

    const base: Listing = {
      id: generateId(),
      addedAt: new Date().toISOString(),
      url: manual.url.trim() || `manual://${generateId()}`,
      name: manual.name.trim(),
      price: Number(manual.price),
      location: manual.location,
      neighborhood: manual.neighborhood.trim() || manual.location.split(",")[0],
      sqft: Number(manual.sqft) || 0,
      bedrooms: Number(manual.bedrooms),
      bathrooms: Number(manual.bathrooms),
      amenities: manual.amenities,
      safetyScore: Math.min(10, Math.max(1, Number(manual.safetyScore) || 7)),
      commuteMinutes: Number(manual.commuteMinutes) || 30,
      notes: manual.notes.trim(),
      platform: manual.platform,
      utilitiesMonthly: Number(manual.utilitiesMonthly) || 0,
      depositMonths: Number(manual.depositMonths),
      brokerFeeMonths: Number(manual.brokerFeeMonths),
      startDate: manual.startDate || undefined,
      endDate: manual.endDate || undefined,
      userRating: manual.userRating > 0 ? manual.userRating : undefined,
      roommatesCount: Number(manual.roommatesCount) || 0,
      aestheticRating: Number(manual.aestheticRating) || 7,
      isFurnished: manual.isFurnished,
      buildingQuality: Number(manual.buildingQuality) || 7,
      centralizedRating: Number(manual.centralizedRating) || 5,
      foodSpotsNearby: manual.foodSpotsNearby
        ? Number(manual.foodSpotsNearby)
        : undefined,
      funLocationsNearby: manual.funLocationsNearby
        ? Number(manual.funLocationsNearby)
        : undefined,
      populationDensity: manual.populationDensity
        ? Number(manual.populationDensity)
        : undefined,
    };
    const [withScores] = computeScores([base], weights);
    onAdd(withScores);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Add Listing</h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => setTab("url")}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px ${
              tab === "url"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Link size={12} />
            From URL
          </button>
          <button
            onClick={() => setTab("manual")}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px ${
              tab === "manual"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <PenLine size={12} />
            Manual Entry
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {tab === "url" && (
            <div className="p-5 space-y-4">
              {/* Tip */}
              <div className="bg-gray-50 rounded-lg px-3 py-2.5">
                <p className="text-xs text-gray-500">{getExtractionTip()}</p>
              </div>

              {/* URL input */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Listing URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && !isExtracting && handleExtract()
                    }
                    placeholder="https://streeteasy.com/listing/..."
                    className="input-base flex-1 text-xs"
                    disabled={isExtracting}
                  />
                  <button
                    onClick={handleExtract}
                    disabled={!url.trim() || isExtracting}
                    className="flex items-center gap-1.5 bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {isExtracting ? (
                      <>
                        <Loader2 size={11} className="animate-spin" />
                        Extracting…
                      </>
                    ) : (
                      <>
                        <ChevronRight size={11} />
                        Extract
                      </>
                    )}
                  </button>
                </div>
                {extractError && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
                    <AlertCircle size={11} />
                    {extractError}
                  </div>
                )}
              </div>

              {/* Sample URLs */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">
                  Sample URLs (demo mode)
                </p>
                <div className="space-y-1">
                  {SAMPLE_URLS.map((sample) => (
                    <button
                      key={sample}
                      onClick={() => setUrl(sample)}
                      className="w-full text-left text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1.5 rounded transition-colors font-mono truncate block"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "manual" && (
            <form onSubmit={handleManualSubmit} className="p-5 space-y-4">
              {manualError && (
                <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                  <AlertCircle size={11} />
                  {manualError}
                </div>
              )}

              {/* Name + URL row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={manual.name}
                    onChange={(e) =>
                      setManual((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Williamsburg 1BR Loft"
                    className="input-base w-full text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Platform
                  </label>
                  <select
                    value={manual.platform}
                    onChange={(e) =>
                      setManual((p) => ({ ...p, platform: e.target.value }))
                    }
                    className="input-base w-full text-xs"
                  >
                    {[
                      "StreetEasy",
                      "Zillow",
                      "Apartments.com",
                      "Craigslist",
                      "Facebook Marketplace",
                      "Other",
                    ].map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Price + sqft row */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Price/mo *
                  </label>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      $
                    </span>
                    <input
                      type="number"
                      value={manual.price}
                      onChange={(e) =>
                        setManual((p) => ({ ...p, price: e.target.value }))
                      }
                      placeholder="2500"
                      className="input-base w-full text-xs pl-5"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Sq ft
                  </label>
                  <input
                    type="number"
                    value={manual.sqft}
                    onChange={(e) =>
                      setManual((p) => ({ ...p, sqft: e.target.value }))
                    }
                    placeholder="750"
                    className="input-base w-full text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Beds / Baths
                  </label>
                  <div className="flex gap-1">
                    <select
                      value={manual.bedrooms}
                      onChange={(e) =>
                        setManual((p) => ({ ...p, bedrooms: e.target.value }))
                      }
                      className="input-base flex-1 text-xs"
                    >
                      {["0", "1", "2", "3", "4"].map((n) => (
                        <option key={n} value={n}>
                          {n === "0" ? "Studio" : `${n}BR`}
                        </option>
                      ))}
                    </select>
                    <select
                      value={manual.bathrooms}
                      onChange={(e) =>
                        setManual((p) => ({ ...p, bathrooms: e.target.value }))
                      }
                      className="input-base flex-1 text-xs"
                    >
                      {["1", "1.5", "2", "2.5", "3"].map((n) => (
                        <option key={n} value={n}>
                          {n}BA
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Location row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Borough
                  </label>
                  <select
                    value={manual.location}
                    onChange={(e) =>
                      setManual((p) => ({ ...p, location: e.target.value }))
                    }
                    className="input-base w-full text-xs"
                  >
                    {BOROUGHS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Neighborhood
                  </label>
                  <input
                    type="text"
                    value={manual.neighborhood}
                    onChange={(e) =>
                      setManual((p) => ({ ...p, neighborhood: e.target.value }))
                    }
                    placeholder="Williamsburg"
                    className="input-base w-full text-xs"
                  />
                </div>
              </div>

              {/* Commute + Safety row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Commute (min)
                  </label>
                  <input
                    type="number"
                    value={manual.commuteMinutes}
                    onChange={(e) =>
                      setManual((p) => ({
                        ...p,
                        commuteMinutes: e.target.value,
                      }))
                    }
                    placeholder="25"
                    min={1}
                    max={120}
                    className="input-base w-full text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Safety Score (1–10)
                  </label>
                  <input
                    type="number"
                    value={manual.safetyScore}
                    onChange={(e) =>
                      setManual((p) => ({ ...p, safetyScore: e.target.value }))
                    }
                    placeholder="7"
                    min={1}
                    max={10}
                    className="input-base w-full text-xs"
                  />
                </div>
              </div>

              {/* Aesthetic + Quality row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Aesthetic (1–10)
                  </label>
                  <input
                    type="number"
                    value={manual.aestheticRating}
                    onChange={(e) =>
                      setManual((p) => ({
                        ...p,
                        aestheticRating: e.target.value,
                      }))
                    }
                    placeholder="7"
                    min={1}
                    max={10}
                    className="input-base w-full text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Bldg Quality (1–10)
                  </label>
                  <input
                    type="number"
                    value={manual.buildingQuality}
                    onChange={(e) =>
                      setManual((p) => ({
                        ...p,
                        buildingQuality: e.target.value,
                      }))
                    }
                    placeholder="7"
                    min={1}
                    max={10}
                    className="input-base w-full text-xs"
                  />
                </div>
              </div>

              {/* Roommates + Furnished row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Roommates
                  </label>
                  <input
                    type="number"
                    value={manual.roommatesCount}
                    onChange={(e) =>
                      setManual((p) => ({
                        ...p,
                        roommatesCount: e.target.value,
                      }))
                    }
                    placeholder="0"
                    min={0}
                    max={10}
                    className="input-base w-full text-xs"
                  />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="isFurnishedAdd"
                    checked={manual.isFurnished}
                    onChange={(e) =>
                      setManual((p) => ({
                        ...p,
                        isFurnished: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label
                    htmlFor="isFurnishedAdd"
                    className="text-xs font-medium text-gray-700"
                  >
                    Is Furnished?
                  </label>
                </div>
              </div>

              {/* Amenities */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Amenities
                </label>
                <div className="flex flex-wrap gap-1 mb-1.5 min-h-[24px]">
                  {manual.amenities.map((a) => (
                    <AmenityChip
                      key={a.id}
                      item={a}
                      onRemove={() =>
                        setManual((p) => ({
                          ...p,
                          amenities: p.amenities.filter((x) => x.id !== a.id),
                        }))
                      }
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowPicker(true)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  {manual.amenities.length > 0
                    ? "Edit amenities"
                    : "+ Add amenities"}
                </button>
                {showPicker && (
                  <AmenitiesPicker
                    selected={manual.amenities}
                    onChange={(items) =>
                      setManual((p) => ({ ...p, amenities: items }))
                    }
                    onClose={() => setShowPicker(false)}
                  />
                )}
              </div>

              {/* URL (optional) */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Listing URL (optional)
                </label>
                <input
                  type="url"
                  value={manual.url}
                  onChange={(e) =>
                    setManual((p) => ({ ...p, url: e.target.value }))
                  }
                  placeholder="https://..."
                  className="input-base w-full text-xs"
                />
              </div>

              {/* Rating & Review */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  User Rating & Review
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setManual((p) => ({ ...p, userRating: star }))
                        }
                        className={`text-lg transition-colors px-0.5 ${manual.userRating >= star ? "text-amber-400" : "text-gray-200 hover:text-gray-300"}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  {manual.userRating > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setManual((p) => ({ ...p, userRating: 0 }))
                      }
                      className="text-[9px] font-bold text-gray-400 hover:text-gray-600 uppercase tracking-tighter bg-gray-100 px-1.5 py-0.5 rounded transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  value={manual.notes}
                  onChange={(e) =>
                    setManual((p) => ({ ...p, notes: e.target.value }))
                  }
                  placeholder="Your thoughts on this place…"
                  rows={2}
                  className="input-base w-full text-xs resize-none"
                />
              </div>

              {/* Location Vibe & Centrality */}
              <div className="border-t border-gray-100 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Location Vibe & Centrality
                  </p>
                  <button
                    type="button"
                    onClick={handleFetchNearby}
                    disabled={
                      isFetchingNearby ||
                      (!manual.neighborhood && !manual.location)
                    }
                    className="flex items-center gap-1 text-[10px] bg-blue-50 text-blue-600 hover:bg-blue-100 px-2 py-1 rounded transition-colors disabled:opacity-50"
                  >
                    {isFetchingNearby ? (
                      <Loader2 size={10} className="animate-spin" />
                    ) : (
                      <Link size={10} />
                    )}
                    Auto-grab
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Central (1-10)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={manual.centralizedRating}
                      onChange={(e) =>
                        setManual((p) => ({
                          ...p,
                          centralizedRating: e.target.value,
                        }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Food Spots
                    </label>
                    <input
                      type="number"
                      value={manual.foodSpotsNearby}
                      onChange={(e) =>
                        setManual((p) => ({
                          ...p,
                          foodSpotsNearby: e.target.value,
                        }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Fun Spots
                    </label>
                    <input
                      type="number"
                      value={manual.funLocationsNearby}
                      onChange={(e) =>
                        setManual((p) => ({
                          ...p,
                          funLocationsNearby: e.target.value,
                        }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Pop. Density
                    </label>
                    <input
                      type="number"
                      value={manual.populationDensity}
                      onChange={(e) =>
                        setManual((p) => ({
                          ...p,
                          populationDensity: e.target.value,
                        }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Financial Details */}
              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                  Financial Details{" "}
                  <span className="text-gray-300 normal-case font-normal">
                    (optional)
                  </span>
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Utilities/mo
                    </label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={manual.utilitiesMonthly}
                        onChange={(e) =>
                          setManual((p) => ({
                            ...p,
                            utilitiesMonthly: e.target.value,
                          }))
                        }
                        placeholder="0"
                        className="input-base w-full text-xs pl-5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Deposit
                    </label>
                    <select
                      value={manual.depositMonths}
                      onChange={(e) =>
                        setManual((p) => ({
                          ...p,
                          depositMonths: e.target.value,
                        }))
                      }
                      className="input-base w-full text-xs"
                    >
                      <option value="0">None</option>
                      <option value="1">1 month</option>
                      <option value="2">2 months</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Broker fee
                    </label>
                    <select
                      value={manual.brokerFeeMonths}
                      onChange={(e) =>
                        setManual((p) => ({
                          ...p,
                          brokerFeeMonths: e.target.value,
                        }))
                      }
                      className="input-base w-full text-xs"
                    >
                      <option value="0">None</option>
                      <option value="1">1 month</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Lease Dates */}
              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                  Lease Dates{" "}
                  <span className="text-gray-300 normal-case font-normal">
                    (optional)
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={manual.startDate}
                      onChange={(e) =>
                        setManual((p) => ({ ...p, startDate: e.target.value }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={manual.endDate}
                      onChange={(e) =>
                        setManual((p) => ({ ...p, endDate: e.target.value }))
                      }
                      min={manual.startDate}
                      className="input-base w-full text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs text-gray-500 px-3 py-1.5 rounded hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs bg-blue-600 text-white font-medium px-4 py-1.5 rounded hover:bg-blue-700 transition-colors"
                >
                  Add Listing
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
