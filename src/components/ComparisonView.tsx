import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Trash2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  BarChart3,
  Sparkles,
  ArrowLeft,
  Calculator,
  Users,
  Pencil,
  MapPin,
  LayoutList,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import {
  Comparison,
  Listing,
  Weights,
  AIRecommendation,
  Budget,
  Roommate,
  ListingRoommateData,
  Destination,
  WEIGHT_KEYS,
} from "../types";
import { computeScores, scoreBarColor } from "../lib/scoring";
import { formatDistance } from "../lib/geocoding";
import { monthsBetween } from "../lib/dates";
import WeightPanel from "./WeightPanel";
import AIPanel from "./AIPanel";
import BudgetPanel, { computeTotal } from "./BudgetPanel";
import RoommatePanel from "./RoommatePanel";
import DestinationPanel from "./DestinationPanel";
import AddListingModal from "./AddListingModal";
import EditListingModal from "./EditListingModal";
import AmenityChip from "./AmenityChip";
import AIChatbot from "./AIChatbot";
import ListingCard from "./ListingCard";

interface ComparisonViewProps {
  comparison: Comparison;
  onUpdate: (id: string, updater: (prev: Comparison) => Comparison) => void;
  onBack: () => void;
}

type RightPanel = "weights" | "ai" | "budget" | "roommates" | "destinations";

const COLUMNS = [
  { key: "name", label: "Name", width: 180 },
  { key: "price", label: "Rent/mo", width: 90 },
  { key: "neighborhood", label: "Neighborhood", width: 120 },
  { key: "sqft", label: "Sqft", width: 70 },
  { key: "bedrooms", label: "Bed/Bath", width: 80 },
  { key: "commuteMinutes", label: "Commute", width: 80 },
  { key: "distances", label: "Distances", width: 140 },
  { key: "safetyScore", label: "Safety", width: 70 },
  { key: "amenities", label: "Amenities", width: 160 },
  { key: "totalCost", label: "Total Cost", width: 90 },
  { key: "aestheticRating", label: "Aesthetic", width: 70 },
  { key: "buildingQuality", label: "Quality", width: 70 },
  { key: "roommatesCount", label: "Roommates", width: 70 },
  { key: "isFurnished", label: "Furnished", width: 70 },
  { key: "weightedTotal", label: "Score", width: 70 },
  { key: "userRating", label: "Stars", width: 80 },
];

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="score-bar w-full h-[3px] bg-gray-100 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${value}%`, backgroundColor: color }}
      />
    </div>
  );
}

export default function ComparisonView({
  comparison,
  onUpdate,
  onBack,
}: ComparisonViewProps) {
  const [rightPanel, setRightPanel] = useState<RightPanel>("ai");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<string>("weightedTotal");
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelWidth, setPanelWidth] = useState(360);
  const [isResizing, setIsResizing] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "cards">("list");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const stopResizing = () => {
    setIsResizing(false);
  };

  const resize = (e: MouseEvent) => {
    if (isResizing) {
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth > 260 && newWidth < 800) {
        setPanelWidth(newWidth);
      }
    }
  };

  useEffect(() => {
    if (isResizing) {
      window.addEventListener("mousemove", resize);
      window.addEventListener("mouseup", stopResizing);
    } else {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
    }
    return () => {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
    };
  }, [isResizing]);

  const listings = comparison.listings;
  const weights = comparison.weights;

  // Always-current ref so async callbacks don't use stale comparison snapshots
  const comparisonRef = useRef(comparison);
  useEffect(() => {
    comparisonRef.current = comparison;
  }, [comparison]);

  // ── Handlers ──────────────────────────────────────────────

  function getEffectiveWeights(w: Weights, active?: (keyof Weights)[]) {
    if (!active) return w;
    const effective = { ...w };
    WEIGHT_KEYS.forEach((k) => {
      if (!active.includes(k)) effective[k] = 0;
    });
    return effective;
  }

  function updateWeights(w: Weights, activeWeights?: (keyof Weights)[]) {
    onUpdate(comparison.id, (prev) => {
      const active = activeWeights ?? prev.activeWeights;
      const effective = getEffectiveWeights(w, active);
      const recomputed = computeScores(prev.listings, effective);
      return {
        ...prev,
        weights: w,
        activeWeights: active,
        listings: recomputed,
      };
    });
  }

  function handleRecommendationUpdate(rec: AIRecommendation) {
    onUpdate(comparison.id, (prev) => ({ ...prev, aiRecommendation: rec }));
  }

  function handleBudgetChange(budget: Budget) {
    onUpdate(comparison.id, (prev) => ({ ...prev, budget }));
  }

  function handleListingFinanceUpdate(
    id: string,
    patch: Partial<
      Pick<
        Listing,
        | "utilitiesMonthly"
        | "depositMonths"
        | "brokerFeeMonths"
        | "startDate"
        | "endDate"
      >
    >,
  ) {
    onUpdate(comparison.id, (prev) => {
      const updated = prev.listings.map((l) =>
        l.id === id ? { ...l, ...patch } : l,
      );
      return { ...prev, listings: updated };
    });
  }

  function handleAddListing(listing: Listing) {
    onUpdate(comparison.id, (prev) => {
      const effective = getEffectiveWeights(prev.weights, prev.activeWeights);
      const newListings = computeScores([...prev.listings, listing], effective);
      return { ...prev, listings: newListings };
    });
  }

  function handleRemoveListing(id: string) {
    onUpdate(comparison.id, (prev) => {
      const effective = getEffectiveWeights(prev.weights, prev.activeWeights);
      const newListings = computeScores(
        prev.listings.filter((l) => l.id !== id),
        effective,
      );
      return { ...prev, listings: newListings };
    });
    if (selectedId === id) setSelectedId(null);
    if (editingListingId === id) setEditingListingId(null);
  }

  function handleUpdateListing(updatedListing: Listing) {
    onUpdate(comparison.id, (prev) => {
      const effective = getEffectiveWeights(prev.weights, prev.activeWeights);
      const newListings = computeScores(
        prev.listings.map((l) =>
          l.id === updatedListing.id ? updatedListing : l,
        ),
        effective,
      );
      return { ...prev, listings: newListings };
    });
  }

  function handleRoommatesChange(roommates: Roommate[]) {
    onUpdate(comparison.id, (prev) => ({ ...prev, roommates }));
  }

  function handleRoommateDataChange(
    roommateData: Record<string, ListingRoommateData>,
  ) {
    onUpdate(comparison.id, (prev) => ({ ...prev, roommateData }));
  }

  function handleDestinationsAndListingsChange(
    destinations: Destination[],
    listings?: Listing[],
  ) {
    onUpdate(comparison.id, (prev) => {
      const nextListings = listings || prev.listings;
      const effective = getEffectiveWeights(prev.weights, prev.activeWeights);
      const withScores = computeScores(nextListings, effective);
      return { ...prev, destinations, listings: withScores };
    });
  }

  function handleSort(key: string) {
    if (sortKey === key) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(key !== "weightedTotal" && key !== "totalCost");
    }
  }

  const budgetMonths = comparison.budget?.durationMonths ?? 3;

  const sorted = [...listings].sort((a, b) => {
    if (sortKey === "totalCost") {
      const activeBudget = comparison.budget ?? { durationMonths: 3 };
      const at = computeTotal(a, activeBudget);
      const bt = computeTotal(b, activeBudget);
      return sortAsc ? at - bt : bt - at;
    }
    const av: unknown = a[sortKey as keyof Listing];
    const bv: unknown = b[sortKey as keyof Listing];
    if (typeof av === "string" && typeof bv === "string") {
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    }
    return sortAsc
      ? ((av as number) || 0) - ((bv as number) || 0)
      : ((bv as number) || 0) - ((av as number) || 0);
  });

  // ── Cell renderers ─────────────────────────────────────────

  function renderCell(listing: Listing, key: string) {
    switch (key) {
      case "name":
        return (
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="truncate font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
              {listing.name}
            </span>
            {listing.url && !listing.url.startsWith("manual://") && (
              <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 text-gray-400 hover:text-blue-500 transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <ExternalLink size={10} />
              </a>
            )}
          </div>
        );
      case "price": {
        const activeBudget = comparison.budget ?? { durationMonths: 3 };
        const total = computeTotal(listing, activeBudget);
        return (
          <div className="space-y-0.5">
            <span className="font-mono">${listing.price.toLocaleString()}</span>
            <p className="text-[9px] text-gray-400 font-medium">
              ${total.toLocaleString()} total
            </p>
          </div>
        );
      }
      case "neighborhood":
        return <span className="truncate">{listing.neighborhood}</span>;
      case "sqft":
        return listing.sqft ? (
          <span className="font-mono">{listing.sqft.toLocaleString()}</span>
        ) : (
          <span className="text-gray-300">—</span>
        );
      case "bedrooms":
        return (
          <span>
            {listing.bedrooms === 0 ? "Studio" : `${listing.bedrooms}BR`} /{" "}
            {listing.bathrooms}BA
          </span>
        );
      case "commuteMinutes":
        return (
          <div className="space-y-1">
            <span className="font-mono">{listing.commuteMinutes}m</span>
            {listing.scores && (
              <ScoreBar
                value={listing.scores.commute}
                color={scoreBarColor(listing.scores.commute)}
              />
            )}
          </div>
        );
      case "distances": {
        const resolvedDests = (comparison.destinations ?? []).filter(
          (d) => d.geocodeStatus === "ok",
        );
        if (resolvedDests.length === 0)
          return <span className="text-gray-300">—</span>;
        if (!listing.coords)
          return <span className="text-gray-300 text-[10px]">Locating…</span>;
        const avg = listing.distanceData?.avgKm;
        if (avg === undefined) return <span className="text-gray-300">—</span>;

        const DEST_COLORS = [
          "bg-violet-50 text-violet-600 border-violet-100",
          "bg-blue-50 text-blue-600 border-blue-100",
          "bg-emerald-50 text-emerald-600 border-emerald-100",
          "bg-amber-50 text-amber-600 border-amber-100",
          "bg-rose-50 text-rose-600 border-rose-100",
        ];

        return (
          <div className="space-y-1.5 py-1">
            <div className="flex flex-wrap gap-1">
              {resolvedDests.map((dest, i) => {
                const km = listing.distanceData?.distances[dest.id];
                return (
                  <div
                    key={dest.id}
                    className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded border text-[9px] font-medium ${DEST_COLORS[i % DEST_COLORS.length]}`}
                  >
                    <span className="opacity-70 px-1 py-0 bg-white/50 rounded-sm">
                      {dest.label[0]}
                    </span>
                    <span>{km !== undefined ? formatDistance(km) : "—"}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold text-gray-700">
                {formatDistance(avg)} avg
              </span>
              {listing.scores && (
                <div className="flex-1">
                  <ScoreBar
                    value={listing.scores.commute}
                    color={scoreBarColor(listing.scores.commute)}
                  />
                </div>
              )}
            </div>
          </div>
        );
      }
      case "safetyScore":
        return (
          <div className="space-y-1">
            <span className="font-mono">{listing.safetyScore}/10</span>
            {listing.scores && (
              <ScoreBar
                value={listing.scores.safety}
                color={scoreBarColor(listing.scores.safety)}
              />
            )}
          </div>
        );
      case "amenities":
        return (
          <div className="flex flex-wrap gap-0.5">
            {listing.amenities.slice(0, 3).map((a) => (
              <AmenityChip key={a.id} item={a} compact />
            ))}
            {listing.amenities.length > 3 && (
              <span className="inline-block text-gray-400 text-[10px] px-1 py-0.5">
                +{listing.amenities.length - 3}
              </span>
            )}
            {listing.amenities.length === 0 && (
              <span className="text-gray-300">—</span>
            )}
          </div>
        );
      case "totalCost": {
        const activeBudget = comparison.budget ?? { durationMonths: 3 };
        const total = computeTotal(listing, activeBudget);
        const lDuration =
          listing.startDate && listing.endDate
            ? monthsBetween(listing.startDate, listing.endDate)
            : activeBudget.startDate && activeBudget.endDate
              ? monthsBetween(activeBudget.startDate, activeBudget.endDate)
              : activeBudget.durationMonths;
        return (
          <div className="space-y-0.5">
            <span className="font-mono text-xs text-slate-700">
              ${total.toLocaleString()}
            </span>
            <p className="text-[9px] text-slate-400">{lDuration}mo total</p>
          </div>
        );
      }
      case "weightedTotal": {
        const score = listing.weightedTotal ?? 0;
        return (
          <div className="space-y-1">
            <span
              className={`score-pill ${score >= 75 ? "high" : score >= 50 ? "mid" : "low"}`}
            >
              {Math.round(score)}
            </span>
            <ScoreBar value={score} color={scoreBarColor(score)} />
          </div>
        );
      }
      case "userRating": {
        const stars = listing.userRating ?? 0;
        return (
          <div className="flex text-amber-400">
            {[1, 2, 3, 4, 5].map((s) => (
              <span key={s} className={s <= stars ? "" : "text-gray-200"}>
                ★
              </span>
            ))}
          </div>
        );
      }
      case "aestheticRating":
        return (
          <div className="space-y-1">
            <span className="font-mono text-xs">
              {listing.aestheticRating}/10
            </span>
            {listing.scores && (
              <ScoreBar
                value={listing.scores.aesthetic}
                color={scoreBarColor(listing.scores.aesthetic)}
              />
            )}
          </div>
        );
      case "buildingQuality":
        return (
          <div className="space-y-1">
            <span className="font-mono text-xs">
              {listing.buildingQuality}/10
            </span>
            {listing.scores && (
              <ScoreBar
                value={listing.scores.quality}
                color={scoreBarColor(listing.scores.quality)}
              />
            )}
          </div>
        );
      case "roommatesCount":
        return (
          <div className="space-y-1">
            <span className="font-mono text-xs">{listing.roommatesCount}</span>
            {listing.scores && (
              <ScoreBar
                value={listing.scores.roommates}
                color={scoreBarColor(listing.scores.roommates)}
              />
            )}
          </div>
        );
      case "isFurnished":
        return (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${listing.isFurnished ? "bg-orange-100 text-orange-700" : "bg-gray-100 text-gray-500"}`}
          >
            {listing.isFurnished ? "Furnished" : "Unfurnished"}
          </span>
        );
      default:
        return null;
    }
  }

  const SortIcon = ({ col }: { col: string }) => {
    if (sortKey !== col) return null;
    return sortAsc ? (
      <ChevronUp size={10} className="ml-0.5 text-blue-500" />
    ) : (
      <ChevronDown size={10} className="ml-0.5 text-blue-500" />
    );
  };

  const editingListing = editingListingId
    ? (listings.find((l) => l.id === editingListingId) ?? null)
    : null;

  // ── Render ─────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex items-center justify-center w-8 h-8 rounded-full text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition-all"
            title="Back to comparisons"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="flex flex-col">
            <h1 className="text-base font-semibold text-gray-900 leading-tight">
              {comparison.name}
            </h1>
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
              {listings.length} listing{listings.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Panel toggles */}
          <div className="flex items-center p-0.5 bg-gray-100/80 rounded-lg">
            {(
              [
                { id: "weights", icon: BarChart3, label: "Weights" },
                { id: "ai", icon: Sparkles, label: "AI" },
                { id: "budget", icon: Calculator, label: "Budget" },
                { id: "roommates", icon: Users, label: "Roommates" },
                { id: "destinations", icon: MapPin, label: "Destinations" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setRightPanel(p.id);
                  setIsSidebarCollapsed(false);
                }}
                className={`flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-md transition-all ${
                  rightPanel === p.id && !isSidebarCollapsed
                    ? "bg-white shadow-sm text-blue-600 font-semibold"
                    : "text-gray-500 hover:text-gray-700 font-medium"
                }`}
              >
                <p.icon size={13} />
                <span className="hidden md:inline">{p.label}</span>
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={`p-2 rounded-lg transition-all ${
              isSidebarCollapsed
                ? "bg-blue-50 text-blue-600 shadow-inner"
                : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            }`}
            title={isSidebarCollapsed ? "Show Panel" : "Hide Panel"}
          >
            {isSidebarCollapsed ? (
              <PanelRightOpen size={18} />
            ) : (
              <PanelRightClose size={18} />
            )}
          </button>

          <div className="h-4 w-[1px] bg-gray-200 mx-1" />

          <div className="flex items-center p-0.5 bg-gray-100/80 rounded-lg">
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === "list"
                  ? "bg-white shadow-sm text-blue-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
              title="List view"
            >
              <LayoutList size={14} />
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === "cards"
                  ? "bg-white shadow-sm text-blue-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
              title="Card view"
            >
              <LayoutGrid size={14} />
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 text-xs bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-all shadow-sm active:scale-95"
          >
            <Plus size={14} />
            Add Listing
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 min-h-0">
        {/* Table area */}
        <div className="flex-1 overflow-auto">
          {listings.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="text-4xl mb-3">🏠</div>
              <p className="text-sm font-medium text-gray-700 mb-1">
                No listings yet
              </p>
              <p className="text-xs text-gray-400 mb-4">
                Add a listing via URL or enter details manually
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-1.5 text-xs bg-blue-600 text-white font-medium px-4 py-2 rounded hover:bg-blue-700 transition-colors"
              >
                <Plus size={12} />
                Add Your First Listing
              </button>
            </div>
          ) : viewMode === "list" ? (
            <table className="data-table">
              <thead>
                <tr>
                  {COLUMNS.map((col) => (
                    <th
                      key={col.key}
                      style={{ minWidth: col.width, maxWidth: col.width }}
                      onClick={() => handleSort(col.key)}
                      className="cursor-pointer select-none hover:bg-gray-200/50 transition-colors"
                    >
                      <div className="flex items-center">
                        {col.label}
                        <SortIcon col={col.key} />
                      </div>
                    </th>
                  ))}
                  <th style={{ width: 36 }} />
                </tr>
              </thead>
              <tbody>
                {sorted.map((listing) => (
                  <tr
                    key={listing.id}
                    className={`cursor-pointer group hover:bg-blue-50/40 transition-colors ${selectedId === listing.id ? "selected" : ""}`}
                    onClick={() => setEditingListingId(listing.id)}
                  >
                    {COLUMNS.map((col) => (
                      <td
                        key={col.key}
                        style={{ minWidth: col.width, maxWidth: col.width }}
                        className={col.key === "weightedTotal" ? "py-2" : ""}
                      >
                        {renderCell(listing, col.key)}
                      </td>
                    ))}
                    <td className="text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveListing(listing.id);
                        }}
                        className="p-1 rounded hover:bg-red-50 hover:text-red-500 text-gray-300 transition-colors"
                      >
                        <Trash2 size={11} />
                      </button>
                    </td>
                  </tr>
                ))}

                {/* Add row */}
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="py-2 px-4">
                    <button
                      onClick={() => setShowAddModal(true)}
                      className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-600 transition-colors group"
                    >
                      <Plus size={12} className="group-hover:text-blue-600" />
                      Add listing
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6 content-start max-w-[1600px] mx-auto">
              {sorted.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  budget={comparison.budget ?? { durationMonths: 3 }}
                  onClick={() => setEditingListingId(listing.id)}
                  onRemove={() => handleRemoveListing(listing.id)}
                />
              ))}

              {/* Add Card */}
              <button
                onClick={() => setShowAddModal(true)}
                className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50/30 transition-all group min-h-[240px]"
              >
                <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center mb-3 group-hover:bg-blue-100 transition-colors">
                  <Plus
                    className="text-gray-400 group-hover:text-blue-600"
                    size={20}
                  />
                </div>
                <span className="text-sm font-medium text-gray-500 group-hover:text-blue-700">
                  Add listing
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Resize handle */}
        {!isSidebarCollapsed && (
          <div
            onMouseDown={startResizing}
            className={`w-1 cursor-col-resize flex-shrink-0 hover:bg-blue-400 transition-colors z-20 relative ${isResizing ? "bg-blue-500" : "bg-gray-200/50"}`}
          >
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-gray-300/30" />
          </div>
        )}

        {/* Right panel */}
        <div
          className={`flex-shrink-0 bg-white shadow-[-4px_0_24px_rgba(0,0,0,0.04)] relative flex flex-col transition-all duration-300 ease-in-out ${isSidebarCollapsed ? "w-12" : ""}`}
          style={{ width: isSidebarCollapsed ? "48px" : `${panelWidth}px` }}
        >
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="absolute -left-3 top-[10%] w-6 h-12 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-200 hover:shadow-sm transition-all z-30 group"
            title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isSidebarCollapsed ? (
              <ChevronLeft
                size={14}
                className="group-hover:scale-110 transition-transform"
              />
            ) : (
              <ChevronRight
                size={14}
                className="group-hover:scale-110 transition-transform"
              />
            )}
          </button>

          {isSidebarCollapsed ? (
            <div className="flex flex-col items-center py-6 gap-6">
              {(
                [
                  { id: "weights", icon: BarChart3 },
                  { id: "ai", icon: Sparkles },
                  { id: "budget", icon: Calculator },
                  { id: "roommates", icon: Users },
                  { id: "destinations", icon: MapPin },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setRightPanel(p.id);
                    setIsSidebarCollapsed(false);
                  }}
                  className={`p-2 rounded-lg transition-all ${
                    rightPanel === p.id
                      ? "bg-blue-50 text-blue-600"
                      : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <p.icon size={18} />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {rightPanel === "weights" && (
                <WeightPanel
                  weights={weights}
                  activeWeights={comparison.activeWeights}
                  onChange={updateWeights}
                />
              )}
              {rightPanel === "ai" && (
                <AIPanel
                  listings={listings}
                  weights={weights}
                  budget={comparison.budget ?? { durationMonths: 3 }}
                  recommendation={comparison.aiRecommendation}
                  onRecommendationUpdate={handleRecommendationUpdate}
                  onEditListing={setEditingListingId}
                />
              )}
              {rightPanel === "budget" && (
                <BudgetPanel
                  listings={listings}
                  budget={comparison.budget ?? { durationMonths: 3 }}
                  onBudgetChange={handleBudgetChange}
                  onListingFinanceUpdate={handleListingFinanceUpdate}
                  onEditListing={setEditingListingId}
                />
              )}
              {rightPanel === "roommates" && (
                <RoommatePanel
                  listings={listings}
                  roommates={comparison.roommates ?? []}
                  roommateData={comparison.roommateData ?? {}}
                  budgetMonths={budgetMonths}
                  onRoommatesChange={handleRoommatesChange}
                  onRoommateDataChange={handleRoommateDataChange}
                  onEditListing={setEditingListingId}
                />
              )}
              {rightPanel === "destinations" && (
                <DestinationPanel
                  listings={listings}
                  destinations={comparison.destinations ?? []}
                  onUpdate={handleDestinationsAndListingsChange}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Expanded detail row for selected listing */}
      {selectedId &&
        (() => {
          const listing = listings.find((l) => l.id === selectedId);
          if (!listing) return null;
          const activeBudget = comparison.budget ?? { durationMonths: 3 };
          const total = computeTotal(listing, activeBudget);
          const lDuration =
            listing.startDate && listing.endDate
              ? monthsBetween(listing.startDate, listing.endDate)
              : activeBudget.startDate && activeBudget.endDate
                ? monthsBetween(activeBudget.startDate, activeBudget.endDate)
                : activeBudget.durationMonths;
          const utils = listing.utilitiesMonthly ?? 0;
          const deposit = listing.price * (listing.depositMonths ?? 1);
          const broker = listing.price * (listing.brokerFeeMonths ?? 0);
          return (
            <div className="border-t border-gray-200 bg-white px-5 py-3 flex-shrink-0 animate-fadeIn">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-sm font-semibold text-gray-900">
                      {listing.name}
                    </h3>
                    <span className="text-[12px] text-slate-500 font-medium">
                      ${listing.price.toLocaleString()} / month ($
                      {total.toLocaleString()} total)
                    </span>
                    <span className="text-xs text-gray-400">
                      {listing.platform}
                    </span>
                    {listing.url && !listing.url.startsWith("manual://") && (
                      <a
                        href={listing.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-500 hover:text-blue-700 flex items-center gap-0.5"
                      >
                        View listing <ExternalLink size={10} />
                      </a>
                    )}
                    <button
                      onClick={() => setEditingListingId(listing.id)}
                      className="flex items-center gap-0.5 text-xs text-slate-400 hover:text-blue-600 transition-colors ml-auto"
                    >
                      <Pencil size={10} /> Edit
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-gray-600">
                    <span>
                      <span className="font-medium text-gray-900">
                        ${listing.price.toLocaleString()}
                      </span>
                      /mo rent
                    </span>
                    {utils > 0 && (
                      <span>
                        <span className="font-medium text-gray-900">
                          +${utils.toLocaleString()}
                        </span>
                        /mo utilities
                      </span>
                    )}
                    <span>{listing.location}</span>
                    {listing.sqft > 0 && (
                      <span>{listing.sqft.toLocaleString()} sqft</span>
                    )}
                    <span>{listing.commuteMinutes} min commute</span>
                    <span>{listing.safetyScore}/10 safety</span>
                    {listing.distanceData &&
                      (comparison.destinations ?? []).some(
                        (d) => d.geocodeStatus === "ok",
                      ) && (
                        <span className="flex items-center gap-1">
                          <MapPin size={10} className="text-gray-400" />
                          {formatDistance(listing.distanceData.avgKm)} avg to
                          destinations
                        </span>
                      )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <span className="text-slate-500">
                      <span className="font-medium text-slate-800">
                        ${(listing.price + utils).toLocaleString()}
                      </span>
                      /mo total
                    </span>
                    {deposit > 0 && (
                      <span className="text-slate-500">
                        <span className="font-medium text-slate-800">
                          ${deposit.toLocaleString()}
                        </span>{" "}
                        deposit
                      </span>
                    )}
                    {broker > 0 && (
                      <span className="text-slate-500">
                        <span className="font-medium text-slate-800">
                          ${broker.toLocaleString()}
                        </span>{" "}
                        broker fee
                      </span>
                    )}
                    <span className="text-blue-600 font-semibold">
                      ${total.toLocaleString()} over {lDuration}mo
                    </span>
                  </div>
                  {listing.distanceData &&
                    (comparison.destinations ?? []).filter(
                      (d) => d.geocodeStatus === "ok",
                    ).length > 0 && (
                      <div className="mt-3 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                        <p className="text-[10px] text-slate-500 font-semibold uppercase mb-2 tracking-wide">
                          Distance Breakdown
                        </p>
                        <div className="flex flex-wrap gap-2.5">
                          {(comparison.destinations ?? [])
                            .filter((d) => d.geocodeStatus === "ok")
                            .map((dest, i) => {
                              const km =
                                listing.distanceData!.distances[dest.id];
                              const colors = [
                                "text-violet-700 bg-violet-100",
                                "text-blue-700 bg-blue-100",
                                "text-emerald-700 bg-emerald-100",
                                "text-amber-700 bg-amber-100",
                                "text-rose-700 bg-rose-100",
                              ];
                              return (
                                <div
                                  key={dest.id}
                                  className="flex flex-col gap-0.5"
                                >
                                  <span
                                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-tight ${colors[i % colors.length]}`}
                                  >
                                    {dest.label}
                                  </span>
                                  <span className="text-xs font-mono font-medium text-slate-600 pl-0.5">
                                    {km !== undefined
                                      ? formatDistance(km)
                                      : "—"}
                                  </span>
                                </div>
                              );
                            })}
                          <div className="flex flex-col gap-0.5 pl-2 ml-2 border-l border-slate-200">
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase bg-slate-200 text-slate-700 tracking-tight">
                              Average
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-800 pl-0.5">
                              {listing.distanceData?.avgKm !== undefined
                                ? formatDistance(listing.distanceData.avgKm)
                                : "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  {/* User Review Section */}
                  {(listing.userRating || listing.notes) && (
                    <div className="mt-3 bg-amber-50 rounded-lg p-3 border border-amber-100">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[10px] text-amber-700 font-bold uppercase tracking-wide">
                          Personal Review
                        </p>
                        <div className="flex text-amber-400 text-xs">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <span
                              key={s}
                              className={
                                s <= (listing.userRating ?? 0)
                                  ? ""
                                  : "opacity-30"
                              }
                            >
                              ★
                            </span>
                          ))}
                        </div>
                      </div>
                      {listing.notes ? (
                        <p className="text-xs text-amber-900 leading-relaxed italic">
                          "{listing.notes}"
                        </p>
                      ) : (
                        <p className="text-xs text-amber-600/60 leading-relaxed italic">
                          No written notes yet.
                        </p>
                      )}
                    </div>
                  )}
                  {listing.amenities.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {listing.amenities.map((a) => (
                        <AmenityChip key={a.id} item={a} />
                      ))}
                    </div>
                  )}
                  {listing.correctionNotes &&
                    listing.correctionNotes.length > 0 && (
                      <p className="mt-1.5 text-[10px] text-yellow-600 font-medium">
                        ✎ {listing.correctionNotes.length} correction note
                        {listing.correctionNotes.length !== 1 ? "s" : ""}
                      </p>
                    )}
                </div>
                <button
                  onClick={() => setSelectedId(null)}
                  className="ml-3 p-1 rounded hover:bg-gray-100 text-gray-400 transition-colors"
                >
                  <ChevronDown size={14} />
                </button>
              </div>
            </div>
          );
        })()}

      <AIChatbot listings={listings} weights={weights} />

      {/* Modals */}
      {showAddModal && (
        <AddListingModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddListing}
          weights={weights}
        />
      )}

      {editingListing && (
        <EditListingModal
          listing={editingListing}
          weights={weights}
          onSave={(updated) => {
            handleUpdateListing(updated);
            setEditingListingId(null);
          }}
          onClose={() => setEditingListingId(null)}
        />
      )}
    </div>
  );
}
