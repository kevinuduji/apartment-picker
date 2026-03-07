import React from "react";
import {
  Building2,
  MapPin,
  Bed,
  Bath,
  Square,
  Clock,
  ExternalLink,
  Trash2,
  MoreVertical,
  Star,
} from "lucide-react";
import { Listing, Budget } from "../types";
import { scoreBarColor } from "../lib/scoring";
import AmenityChip from "./AmenityChip";
import { computeTotal } from "./BudgetPanel";
import { monthsBetween } from "../lib/dates";

interface ListingCardProps {
  listing: Listing;
  budget?: Budget;
  onClick: () => void;
  onRemove: (e: React.MouseEvent) => void;
}

export default function ListingCard({
  listing,
  budget,
  onClick,
  onRemove,
}: ListingCardProps) {
  const score = listing.weightedTotal ?? 0;

  const totalCost = budget ? computeTotal(listing, budget) : null;
  const duration = budget
    ? listing.startDate && listing.endDate
      ? monthsBetween(listing.startDate, listing.endDate)
      : budget.startDate && budget.endDate
        ? monthsBetween(budget.startDate, budget.endDate)
        : budget.durationMonths
    : null;

  return (
    <div
      onClick={onClick}
      className="group relative bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all cursor-pointer overflow-hidden flex flex-col"
    >
      {/* Header with Score */}
      <div className="p-4 pb-3 border-b border-gray-50 bg-gray-50/30">
        <div className="flex justify-between items-start gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
              {listing.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5 text-gray-500 text-xs">
              <MapPin size={10} className="flex-shrink-0" />
              <span className="truncate">{listing.neighborhood}</span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <div
              className={`
              w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shadow-sm
              ${score >= 75 ? "bg-green-50 text-green-700" : score >= 50 ? "bg-yellow-50 text-yellow-700" : "bg-red-50 text-red-700"}
            `}
            >
              {Math.round(score)}
            </div>
          </div>
        </div>
      </div>

      {/* Main Stats */}
      <div className="p-4 flex-1">
        <div className="flex flex-col mb-4">
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold text-gray-900">
              ${listing.price.toLocaleString()}
            </span>
            <span className="text-gray-400 text-[11px] font-medium uppercase tracking-tight">
              / month
            </span>
          </div>
          {totalCost !== null && (
            <div className="text-[10px] text-gray-400 font-medium mt-0.5">
              ${totalCost.toLocaleString()} total ({duration}mo)
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-[11px] text-gray-600">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-gray-500">
              <Bed size={11} />
            </div>
            <span>
              {listing.bedrooms === 0 ? "Studio" : `${listing.bedrooms} Bed`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-gray-500">
              <Bath size={11} />
            </div>
            <span>{listing.bathrooms} Bath</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-gray-500">
              <Square size={11} />
            </div>
            <span>
              {listing.sqft ? `${listing.sqft.toLocaleString()} sqft` : "—"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-gray-500">
              <Clock size={11} />
            </div>
            <span>{listing.commuteMinutes}m comm.</span>
          </div>
        </div>

        {/* Centralized / Vibe */}
        {listing.centralizedRating !== undefined && (
          <div className="mt-4 flex items-center justify-between gap-1.5 border-t border-gray-100 pt-3">
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                Vibe / Location
              </span>
              <span className="text-xs font-semibold text-gray-900">
                {listing.centralizedRating}/10
              </span>
            </div>
            <div className="flex gap-3 text-[10px] text-gray-500">
              {listing.foodSpotsNearby !== undefined && (
                <div className="flex items-center gap-1">
                  <span>🍔</span> {listing.foodSpotsNearby}
                </div>
              )}
              {listing.funLocationsNearby !== undefined && (
                <div className="flex items-center gap-1">
                  <span>🎉</span> {listing.funLocationsNearby}
                </div>
              )}
              {listing.populationDensity !== undefined && (
                <div className="flex items-center gap-1">
                  <span>👥</span>{" "}
                  {(listing.populationDensity / 1000).toFixed(1)}k/mi²
                </div>
              )}
            </div>
          </div>
        )}

        {/* User Rating */}
        {listing.userRating !== undefined && (
          <div className="mt-4 flex items-center gap-1.5">
            <div className="flex text-amber-400">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={10}
                  fill={
                    s <= (listing.userRating || 0) ? "currentColor" : "none"
                  }
                  className={
                    s <= (listing.userRating || 0) ? "" : "text-gray-200"
                  }
                />
              ))}
            </div>
            <span className="text-[10px] text-gray-400 font-medium">
              {listing.userRating}/5
            </span>
          </div>
        )}

        {/* Amenities */}
        <div className="mt-4 flex flex-wrap gap-1">
          {listing.amenities.slice(0, 3).map((a) => (
            <AmenityChip key={a.id} item={a} compact />
          ))}
          {listing.amenities.length > 3 && (
            <div className="px-1.5 py-0.5 rounded-md bg-gray-50 text-gray-400 text-[9px] font-medium border border-gray-100">
              +{listing.amenities.length - 3}
            </div>
          )}
        </div>
      </div>

      {/* Footer/Actions */}
      <div className="px-4 py-3 bg-white border-t border-gray-50 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-2">
          {listing.url && !listing.url.startsWith("manual://") && (
            <a
              href={listing.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink size={14} />
            </a>
          )}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(e);
          }}
          className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
