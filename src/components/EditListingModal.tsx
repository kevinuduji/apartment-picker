import React, { useState } from "react";
import { X, Pencil } from "lucide-react";
import { Listing, Weights, AmenityItem, CorrectionNote } from "../types";
import { computeScores } from "../lib/scoring";
import { fetchNearbyData } from "../lib/geocoding";
import { Loader2, Link } from "lucide-react";
import AmenityChip from "./AmenityChip";
import AmenitiesPicker from "./AmenitiesPicker";

interface EditListingModalProps {
  listing: Listing;
  weights: Weights;
  onSave: (updated: Listing) => void;
  onClose: () => void;
}

type TabId = "core" | "amenities" | "notes";

const BOROUGHS = [
  "Manhattan, NY",
  "Brooklyn, NY",
  "Queens, NY",
  "Bronx, NY",
  "Staten Island, NY",
];

const CORRECTION_FIELDS = [
  "price",
  "sqft",
  "bedrooms",
  "bathrooms",
  "commuteMinutes",
  "safetyScore",
  "neighborhood",
  "centralizedRating",
  "location",
  "name",
  "notes",
];

export default function EditListingModal({
  listing,
  weights,
  onSave,
  onClose,
}: EditListingModalProps) {
  const [tab, setTab] = useState<TabId>("core");
  const [showPicker, setShowPicker] = useState(false);

  // Draft state for core details
  const [draft, setDraft] = useState({
    name: listing.name,
    url: listing.url,
    price: String(listing.price),
    location: listing.location,
    neighborhood: listing.neighborhood,
    sqft: String(listing.sqft),
    bedrooms: String(listing.bedrooms),
    bathrooms: String(listing.bathrooms),
    safetyScore: String(listing.safetyScore),
    commuteMinutes: String(listing.commuteMinutes),
    notes: listing.notes,
    platform: listing.platform,
    utilitiesMonthly: String(listing.utilitiesMonthly ?? ""),
    depositMonths: String(listing.depositMonths ?? 1),
    brokerFeeMonths: String(listing.brokerFeeMonths ?? 0),
    startDate: listing.startDate ?? "",
    endDate: listing.endDate ?? "",
    userRating: listing.userRating ?? 0,
    roommatesCount: String(listing.roommatesCount ?? 0),
    aestheticRating: String(listing.aestheticRating ?? 7),
    isFurnished: listing.isFurnished ?? false,
    buildingQuality: String(listing.buildingQuality ?? 7),
    centralizedRating: String(listing.centralizedRating ?? 5),
    foodSpotsNearby:
      listing.foodSpotsNearby !== undefined
        ? String(listing.foodSpotsNearby)
        : "",
    funLocationsNearby:
      listing.funLocationsNearby !== undefined
        ? String(listing.funLocationsNearby)
        : "",
    populationDensity:
      listing.populationDensity !== undefined
        ? String(listing.populationDensity)
        : "",
  });
  const [isFetchingNearby, setIsFetchingNearby] = useState(false);
  const [amenities, setAmenities] = useState<AmenityItem[]>(listing.amenities);

  // Correction notes state
  const [correctionNotes, setCorrectionNotes] = useState<CorrectionNote[]>(
    listing.correctionNotes ?? [],
  );
  const [noteField, setNoteField] = useState("price");
  const [noteOriginal, setNoteOriginal] = useState("");
  const [noteCorrected, setNoteCorrected] = useState("");
  const [noteText, setNoteText] = useState("");

  // Detect modified fields
  async function handleFetchNearby() {
    setIsFetchingNearby(true);
    try {
      const addr = draft.neighborhood || draft.location;
      const data = await fetchNearbyData(addr);
      setDraft((prev) => ({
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

  function isModified(field: keyof typeof draft): boolean {
    const orig = listing[field as keyof Listing];
    return String(orig ?? "") !== draft[field];
  }

  function label(text: string, field?: keyof typeof draft) {
    const modified = field && isModified(field);
    return (
      <div className="flex items-center gap-1.5 mb-1">
        <label className="text-xs font-medium text-gray-700">{text}</label>
        {modified && (
          <span className="text-[9px] font-semibold px-1 py-0.5 bg-yellow-100 text-yellow-700 rounded">
            Modified
          </span>
        )}
      </div>
    );
  }

  function handleSave() {
    const updated: Listing = {
      ...listing,
      name: draft.name.trim() || listing.name,
      url: draft.url.trim() || listing.url,
      price: Number(draft.price) || listing.price,
      location: draft.location,
      neighborhood: draft.neighborhood.trim() || listing.neighborhood,
      sqft: Number(draft.sqft) || listing.sqft,
      bedrooms: Number(draft.bedrooms),
      bathrooms: Number(draft.bathrooms),
      safetyScore: Math.min(
        10,
        Math.max(1, Number(draft.safetyScore) || listing.safetyScore),
      ),
      commuteMinutes: Number(draft.commuteMinutes) || listing.commuteMinutes,
      notes: draft.notes,
      platform: draft.platform,
      utilitiesMonthly: Number(draft.utilitiesMonthly) || 0,
      depositMonths: Number(draft.depositMonths),
      brokerFeeMonths: Number(draft.brokerFeeMonths),
      startDate: draft.startDate || undefined,
      endDate: draft.endDate || undefined,
      amenities,
      userRating: draft.userRating > 0 ? draft.userRating : undefined,
      roommatesCount: Number(draft.roommatesCount) || 0,
      aestheticRating: Number(draft.aestheticRating) || 7,
      isFurnished: draft.isFurnished,
      buildingQuality: Number(draft.buildingQuality) || 7,
      centralizedRating: Number(draft.centralizedRating) || 5,
      foodSpotsNearby: draft.foodSpotsNearby
        ? Number(draft.foodSpotsNearby)
        : undefined,
      funLocationsNearby: draft.funLocationsNearby
        ? Number(draft.funLocationsNearby)
        : undefined,
      populationDensity: draft.populationDensity
        ? Number(draft.populationDensity)
        : undefined,
      correctionNotes,
    };
    const [withScores] = computeScores([updated], weights);
    onSave(withScores);
  }

  function addCorrectionNote() {
    if (!noteText.trim()) return;
    const note: CorrectionNote = {
      field: noteField,
      originalValue: noteOriginal,
      correctedValue: noteCorrected,
      note: noteText.trim(),
      correctedAt: new Date().toISOString(),
    };
    setCorrectionNotes((prev) => [...prev, note]);
    setNoteOriginal("");
    setNoteCorrected("");
    setNoteText("");
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "core", label: "Core Details" },
    { id: "amenities", label: `Amenities (${amenities.length})` },
    { id: "notes", label: `Correction Notes (${correctionNotes.length})` },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Edit Listing
              </h2>
              <p className="text-[11px] text-gray-400 truncate max-w-[340px]">
                {listing.name}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-gray-100 transition-colors"
            >
              <X size={16} className="text-gray-500" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-100">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 text-xs font-medium transition-colors border-b-2 -mb-px ${
                  tab === t.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Body */}
          <div className="overflow-y-auto flex-1">
            {/* ── Core Details ── */}
            {tab === "core" && (
              <div className="p-5 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    {label("Name", "name")}
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, name: e.target.value }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    {label("Platform", "platform")}
                    <select
                      value={draft.platform}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, platform: e.target.value }))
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

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    {label("Price/mo", "price")}
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                        $
                      </span>
                      <input
                        type="number"
                        value={draft.price}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, price: e.target.value }))
                        }
                        className="input-base w-full text-xs pl-5"
                      />
                    </div>
                  </div>
                  <div>
                    {label("Sq ft", "sqft")}
                    <input
                      type="number"
                      value={draft.sqft}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, sqft: e.target.value }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    {label("Beds / Baths")}
                    <div className="flex gap-1">
                      <select
                        value={draft.bedrooms}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, bedrooms: e.target.value }))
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
                        value={draft.bathrooms}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, bathrooms: e.target.value }))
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    {label("Borough", "location")}
                    <select
                      value={draft.location}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, location: e.target.value }))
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
                    {label("Neighborhood", "neighborhood")}
                    <input
                      type="text"
                      value={draft.neighborhood}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          neighborhood: e.target.value,
                        }))
                      }
                      className="input-base w-full text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    {label("Commute (min)", "commuteMinutes")}
                    <input
                      type="number"
                      value={draft.commuteMinutes}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          commuteMinutes: e.target.value,
                        }))
                      }
                      min={1}
                      max={120}
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    {label("Safety Score (1–10)", "safetyScore")}
                    <input
                      type="number"
                      value={draft.safetyScore}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, safetyScore: e.target.value }))
                      }
                      min={1}
                      max={10}
                      className="input-base w-full text-xs"
                    />
                  </div>
                </div>

                {/* Aesthetic + Quality row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    {label("Aesthetic (1–10)", "aestheticRating")}
                    <input
                      type="number"
                      value={draft.aestheticRating}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          aestheticRating: e.target.value,
                        }))
                      }
                      min={1}
                      max={10}
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div>
                    {label("Bldg Quality (1–10)", "buildingQuality")}
                    <input
                      type="number"
                      value={draft.buildingQuality}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          buildingQuality: e.target.value,
                        }))
                      }
                      min={1}
                      max={10}
                      className="input-base w-full text-xs"
                    />
                  </div>
                </div>

                {/* Roommates + Furnished row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    {label("Roommates", "roommatesCount")}
                    <input
                      type="number"
                      value={draft.roommatesCount}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          roommatesCount: e.target.value,
                        }))
                      }
                      min={0}
                      max={10}
                      className="input-base w-full text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      type="checkbox"
                      id="isFurnishedEdit"
                      checked={draft.isFurnished}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          isFurnished: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label
                      htmlFor="isFurnishedEdit"
                      className="text-xs font-medium text-gray-700"
                    >
                      Is Furnished?
                    </label>
                  </div>
                </div>

                <div>
                  {label("User Rating & Review", "notes")}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, userRating: star }))
                          }
                          className={`text-lg transition-colors px-0.5 ${draft.userRating >= star ? "text-amber-400" : "text-gray-200 hover:text-gray-300"}`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    {draft.userRating > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({ ...p, userRating: 0 }))
                        }
                        className="text-[9px] font-bold text-gray-400 hover:text-gray-600 uppercase tracking-tighter bg-gray-100 px-1.5 py-0.5 rounded transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <textarea
                    value={draft.notes}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, notes: e.target.value }))
                    }
                    placeholder="Write your personal review or notes here..."
                    rows={3}
                    className="input-base w-full text-xs resize-none"
                  />
                </div>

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
                        (!draft.neighborhood && !draft.location)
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
                      {label("Central (1-10)", "centralizedRating")}
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={draft.centralizedRating}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            centralizedRating: e.target.value,
                          }))
                        }
                        className="input-base w-full text-xs"
                      />
                    </div>
                    <div>
                      {label("Food Spots", "foodSpotsNearby")}
                      <input
                        type="number"
                        value={draft.foodSpotsNearby}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            foodSpotsNearby: e.target.value,
                          }))
                        }
                        className="input-base w-full text-xs"
                      />
                    </div>
                    <div>
                      {label("Fun Spots", "funLocationsNearby")}
                      <input
                        type="number"
                        value={draft.funLocationsNearby}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            funLocationsNearby: e.target.value,
                          }))
                        }
                        className="input-base w-full text-xs"
                      />
                    </div>
                    <div>
                      {label("Pop. Density", "populationDensity")}
                      <input
                        type="number"
                        value={draft.populationDensity}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            populationDensity: e.target.value,
                          }))
                        }
                        className="input-base w-full text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                    Financial Details
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      {label("Utilities/mo", "utilitiesMonthly")}
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                          $
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={draft.utilitiesMonthly}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              utilitiesMonthly: e.target.value,
                            }))
                          }
                          className="input-base w-full text-xs pl-5"
                        />
                      </div>
                    </div>
                    <div>
                      {label("Deposit", "depositMonths")}
                      <select
                        value={draft.depositMonths}
                        onChange={(e) =>
                          setDraft((p) => ({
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
                      {label("Broker fee", "brokerFeeMonths")}
                      <select
                        value={draft.brokerFeeMonths}
                        onChange={(e) =>
                          setDraft((p) => ({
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

                <div className="border-t border-gray-100 pt-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                    Lease Dates (Optional)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      {label("Start Date")}
                      <input
                        type="date"
                        value={draft.startDate}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, startDate: e.target.value }))
                        }
                        className="input-base w-full text-xs"
                      />
                    </div>
                    <div>
                      {label("End Date")}
                      <input
                        type="date"
                        value={draft.endDate}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, endDate: e.target.value }))
                        }
                        min={draft.startDate}
                        className="input-base w-full text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Amenities ── */}
            {tab === "amenities" && (
              <div className="p-5 space-y-3">
                {amenities.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No amenities selected.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {amenities.map((a) => (
                      <AmenityChip
                        key={a.id}
                        item={a}
                        onRemove={() =>
                          setAmenities((prev) =>
                            prev.filter((x) => x.id !== a.id),
                          )
                        }
                      />
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowPicker(true)}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                >
                  <Pencil size={11} />
                  {amenities.length > 0 ? "Edit amenities" : "+ Add amenities"}
                </button>
              </div>
            )}

            {/* ── Correction Notes ── */}
            {tab === "notes" && (
              <div className="p-5 space-y-4">
                {correctionNotes.length > 0 && (
                  <div className="space-y-2">
                    {correctionNotes.map((cn, i) => (
                      <div
                        key={i}
                        className="border border-slate-100 rounded-lg p-2.5 bg-slate-50 text-xs space-y-0.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-700 capitalize">
                            {cn.field}
                          </span>
                          {cn.originalValue !== "" && (
                            <span className="text-slate-400">
                              {String(cn.originalValue)} →{" "}
                              {String(cn.correctedValue)}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500">{cn.note}</p>
                        <p className="text-[10px] text-slate-300">
                          {new Date(cn.correctedAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border border-slate-200 rounded-lg p-3 space-y-2">
                  <p className="text-xs font-medium text-slate-600">
                    Add Correction Note
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">
                        Field
                      </label>
                      <select
                        value={noteField}
                        onChange={(e) => setNoteField(e.target.value)}
                        className="input-base w-full text-[11px] py-0.5"
                      >
                        {CORRECTION_FIELDS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">
                        Original
                      </label>
                      <input
                        type="text"
                        value={noteOriginal}
                        onChange={(e) => setNoteOriginal(e.target.value)}
                        placeholder="was..."
                        className="input-base w-full text-[11px] py-0.5"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">
                        Corrected
                      </label>
                      <input
                        type="text"
                        value={noteCorrected}
                        onChange={(e) => setNoteCorrected(e.target.value)}
                        placeholder="now..."
                        className="input-base w-full text-[11px] py-0.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">
                      Note
                    </label>
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Why was this corrected?"
                      rows={2}
                      className="input-base w-full text-[11px] resize-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addCorrectionNote}
                    disabled={!noteText.trim()}
                    className="text-[11px] bg-slate-600 text-white px-3 py-1 rounded hover:bg-slate-700 transition-colors disabled:opacity-40"
                  >
                    + Add Note
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-100 bg-gray-50">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-gray-500 px-3 py-1.5 rounded hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="text-xs bg-blue-600 text-white font-medium px-4 py-1.5 rounded hover:bg-blue-700 transition-colors"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>

      {/* AmenitiesPicker at z-[60] so it sits above this modal */}
      {showPicker && (
        <div className="z-[60] fixed inset-0">
          <AmenitiesPicker
            selected={amenities}
            onChange={setAmenities}
            onClose={() => setShowPicker(false)}
          />
        </div>
      )}
    </>
  );
}
