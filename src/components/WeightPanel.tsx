import React from "react";
import { Plus, X } from "lucide-react";
import {
  Weights,
  WEIGHT_LABELS,
  WEIGHT_DESCRIPTIONS,
  WEIGHT_KEYS,
  INITIAL_ACTIVE_WEIGHTS,
} from "../types";

interface WeightPanelProps {
  weights: Weights;
  activeWeights?: (keyof Weights)[];
  onChange: (weights: Weights, activeWeights?: (keyof Weights)[]) => void;
}

const WEIGHT_ICONS: Record<keyof Weights, string> = {
  price: "💰",
  commute: "🚇",
  sqft: "📐",
  safety: "🛡️",
  amenities: "⭐",
  bathrooms: "🛀",
  roommates: "👥",
  aesthetic: "✨",
  furnished: "🛋️",
  quality: "🏗️",
  centralized: "📍",
};

const COLORS: Record<keyof Weights, string> = {
  price: "bg-emerald-400",
  commute: "bg-blue-400",
  sqft: "bg-purple-400",
  safety: "bg-amber-400",
  amenities: "bg-rose-400",
  bathrooms: "bg-cyan-400",
  roommates: "bg-indigo-400",
  aesthetic: "bg-pink-400",
  furnished: "bg-orange-400",
  quality: "bg-slate-400",
  centralized: "bg-lime-400",
};

export default function WeightPanel({
  weights,
  activeWeights,
  onChange,
}: WeightPanelProps) {
  const currentActive = activeWeights ?? WEIGHT_KEYS;
  const availableKeys = WEIGHT_KEYS.filter((k) => !currentActive.includes(k));

  function handleChange(key: keyof Weights, value: number) {
    onChange({ ...weights, [key]: value }, currentActive);
  }

  function handleReset() {
    onChange(
      {
        price: 8,
        commute: 7,
        sqft: 5,
        safety: 6,
        amenities: 4,
        bathrooms: 5,
        roommates: 6,
        aesthetic: 4,
        furnished: 3,
        quality: 5,
        centralized: 5,
      },
      [...INITIAL_ACTIVE_WEIGHTS],
    );
  }

  function handleAddWeight(e: React.ChangeEvent<HTMLSelectElement>) {
    const val = e.target.value as keyof Weights;
    if (val && !currentActive.includes(val)) {
      onChange(weights, [...currentActive, val]);
    }
  }

  function handleRemoveWeight(key: keyof Weights) {
    onChange(
      weights,
      currentActive.filter((k) => k !== key),
    );
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
          Priority Weights
        </h3>
        <button
          onClick={handleReset}
          className="text-xs text-blue-500 hover:text-blue-700 transition-colors"
        >
          Reset
        </button>
      </div>

      {availableKeys.length > 0 && (
        <div className="mb-4">
          <select
            className="w-full text-xs border border-gray-200 rounded p-1.5 bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-500"
            onChange={handleAddWeight}
            value=""
          >
            <option value="" disabled>
              + Add more priorities
            </option>
            {availableKeys.map((k) => (
              <option key={k} value={k}>
                {WEIGHT_ICONS[k]} {WEIGHT_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
      )}

      {currentActive.length === 0 && (
        <p className="text-xs text-gray-400 mb-4 italic">
          No priorities selected. Everything assumes neutral weight.
        </p>
      )}

      <div className="space-y-3">
        {currentActive.map((key) => {
          const value = weights[key];
          return (
            <div key={key} className="bg-white group relative">
              <div className="flex items-center justify-between mb-1 pr-6">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm leading-none">
                    {WEIGHT_ICONS[key]}
                  </span>
                  <span className="text-xs font-semibold text-gray-700">
                    {WEIGHT_LABELS[key]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-blue-600 w-4 text-right">
                    {value}
                  </span>
                  <WeightBar value={value} />
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={value}
                onChange={(e) => handleChange(key, Number(e.target.value))}
                className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <p className="text-[10px] text-gray-400 leading-tight mt-1 pr-6 italic">
                {WEIGHT_DESCRIPTIONS[key]}
              </p>
              <button
                onClick={() => handleRemoveWeight(key)}
                className="absolute right-0 top-0 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-0.5"
                title="Remove priority"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Weight distribution */}
      {currentActive.length > 0 && (
        <div className="mt-5 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-2">Distribution</p>
          <div className="flex h-2 rounded overflow-hidden gap-0.5">
            {currentActive.map((key) => {
              const total =
                currentActive.reduce((s, k) => s + (weights[k] ?? 0), 0) || 1;
              const pct = ((weights[key] ?? 0) / total) * 100;
              return (
                <div
                  key={key}
                  className={`${COLORS[key]} transition-all duration-300 rounded-sm`}
                  style={{ width: `${pct}%` }}
                  title={`${WEIGHT_LABELS[key]}: ${Math.round(pct)}%`}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
            {currentActive.map((key) => {
              const total =
                currentActive.reduce((s, k) => s + (weights[k] ?? 0), 0) || 1;
              const pct = ((weights[key] ?? 0) / total) * 100;
              if (pct < 5) return null; // hide segments with very low weight from legend
              return (
                <div key={key} className="flex items-center gap-1">
                  <div className={`w-2 h-2 rounded-sm ${COLORS[key]}`} />
                  <span className="text-[10px] text-gray-500">
                    {WEIGHT_LABELS[key].split(" ")[0]} {Math.round(pct)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function WeightBar({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 10 }, (_, i) => (
        <div
          key={i}
          className={`w-1 h-2.5 rounded-sm transition-colors ${
            i < value ? "bg-blue-500" : "bg-gray-200"
          }`}
        />
      ))}
    </div>
  );
}
