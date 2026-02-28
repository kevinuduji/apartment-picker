import React from 'react';
import { Weights, WEIGHT_LABELS, WEIGHT_DESCRIPTIONS } from '../types';

interface WeightPanelProps {
  weights: Weights;
  onChange: (weights: Weights) => void;
}

const WEIGHT_KEYS = ['price', 'commute', 'sqft', 'safety', 'amenities'] as const;

const WEIGHT_ICONS: Record<keyof Weights, string> = {
  price: '💰',
  commute: '🚇',
  sqft: '📐',
  safety: '🛡️',
  amenities: '⭐',
};

export default function WeightPanel({ weights, onChange }: WeightPanelProps) {
  function handleChange(key: keyof Weights, value: number) {
    onChange({ ...weights, [key]: value });
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
          Priority Weights
        </h3>
        <button
          onClick={() =>
            onChange({ price: 8, commute: 7, sqft: 5, safety: 6, amenities: 4 })
          }
          className="text-xs text-blue-500 hover:text-blue-700 transition-colors"
        >
          Reset
        </button>
      </div>

      <div className="space-y-4">
        {WEIGHT_KEYS.map(key => {
          const value = weights[key];
          return (
            <div key={key}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm leading-none">{WEIGHT_ICONS[key]}</span>
                  <span className="text-xs font-medium text-gray-700">
                    {WEIGHT_LABELS[key]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-blue-600 w-4 text-right">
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
                onChange={e => handleChange(key, Number(e.target.value))}
                className="w-full"
              />
              <p className="text-xs text-gray-400 mt-0.5">{WEIGHT_DESCRIPTIONS[key]}</p>
            </div>
          );
        })}
      </div>

      {/* Weight distribution */}
      <div className="mt-5 pt-4 border-t border-gray-100">
        <p className="text-xs text-gray-500 mb-2">Distribution</p>
        <div className="flex h-2 rounded overflow-hidden gap-0.5">
          {WEIGHT_KEYS.map(key => {
            const total = WEIGHT_KEYS.reduce((s, k) => s + weights[k], 0) || 1;
            const pct = (weights[key] / total) * 100;
            const colors: Record<keyof Weights, string> = {
              price: 'bg-emerald-400',
              commute: 'bg-blue-400',
              sqft: 'bg-purple-400',
              safety: 'bg-amber-400',
              amenities: 'bg-rose-400',
            };
            return (
              <div
                key={key}
                className={`${colors[key]} transition-all duration-300 rounded-sm`}
                style={{ width: `${pct}%` }}
                title={`${WEIGHT_LABELS[key]}: ${Math.round(pct)}%`}
              />
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
          {WEIGHT_KEYS.map(key => {
            const total = WEIGHT_KEYS.reduce((s, k) => s + weights[k], 0) || 1;
            const pct = (weights[key] / total) * 100;
            const colors: Record<keyof Weights, string> = {
              price: 'bg-emerald-400',
              commute: 'bg-blue-400',
              sqft: 'bg-purple-400',
              safety: 'bg-amber-400',
              amenities: 'bg-rose-400',
            };
            return (
              <div key={key} className="flex items-center gap-1">
                <div className={`w-2 h-2 rounded-sm ${colors[key]}`} />
                <span className="text-xs text-gray-500">{WEIGHT_LABELS[key].split(' ')[0]} {Math.round(pct)}%</span>
              </div>
            );
          })}
        </div>
      </div>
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
            i < value ? 'bg-blue-500' : 'bg-gray-200'
          }`}
        />
      ))}
    </div>
  );
}
