import React, { useState, useMemo } from 'react';
import { X, Search } from 'lucide-react';
import { AmenityItem, AmenityRating } from '../types';
import { AMENITY_CATALOG, getAmenityLabel, RATING_CONFIG } from '../lib/amenities';

interface AmenitiesPickerProps {
  selected: AmenityItem[];
  onChange: (items: AmenityItem[]) => void;
  onClose: () => void;
}

export default function AmenitiesPicker({ selected, onChange, onClose }: AmenitiesPickerProps) {
  const [draft, setDraft] = useState<AmenityItem[]>(selected);
  const [search, setSearch] = useState('');

  const selectedMap = useMemo(() => {
    const m = new Map<string, AmenityItem>();
    draft.forEach(a => m.set(a.id, a));
    return m;
  }, [draft]);

  const filteredCatalog = useMemo(() => {
    if (!search.trim()) return AMENITY_CATALOG;
    const q = search.toLowerCase();
    return AMENITY_CATALOG
      .map(cat => ({
        ...cat,
        amenities: cat.amenities.filter(a =>
          a.label.toLowerCase().includes(q) || a.id.includes(q)
        ),
      }))
      .filter(cat => cat.amenities.length > 0);
  }, [search]);

  function toggleItem(id: string) {
    setDraft(prev => {
      if (prev.some(a => a.id === id)) {
        return prev.filter(a => a.id !== id);
      }
      return [...prev, { id }];
    });
  }

  function setRating(id: string, rating: AmenityRating) {
    setDraft(prev =>
      prev.map(a => {
        if (a.id !== id) return a;
        // clicking same rating clears it
        return a.rating === rating ? { id } : { id, rating };
      })
    );
  }

  function handleDone() {
    onChange(draft);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-800">Select Amenities</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-2 border-b border-slate-100">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search amenities..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
          </div>
        </div>

        {/* Scrollable category grid */}
        <div className="overflow-y-auto flex-1 px-4 py-3 space-y-5">
          {filteredCatalog.map(cat => (
            <div key={cat.id}>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
                {cat.label}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {cat.amenities.map(amenity => {
                  const item = selectedMap.get(amenity.id);
                  const isSelected = Boolean(item);

                  let tileBg = 'bg-white border-slate-200 text-slate-600 hover:border-slate-300';
                  if (isSelected) {
                    if (item?.rating && RATING_CONFIG[item.rating]) {
                      const cfg = RATING_CONFIG[item.rating];
                      tileBg = `${cfg.bg} border-${item.rating === 'great' ? 'green' : item.rating === 'ok' ? 'yellow' : 'red'}-400 ${cfg.color}`;
                    } else {
                      tileBg = 'bg-blue-50 border-blue-500 text-blue-700';
                    }
                  }

                  return (
                    <div key={amenity.id} className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => toggleItem(amenity.id)}
                        className={`text-left px-2 py-2 rounded-lg border text-[11px] font-medium transition-all ${tileBg}`}
                      >
                        {amenity.label}
                        {isSelected && <span className="ml-1 text-[9px]">✓</span>}
                      </button>

                      {/* Rating buttons — only shown when selected */}
                      {isSelected && (
                        <div className="flex gap-0.5">
                          {(['great', 'ok', 'poor'] as AmenityRating[]).map(r => {
                            const cfg = RATING_CONFIG[r];
                            const active = item?.rating === r;
                            return (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setRating(amenity.id, r)}
                                className={`flex-1 text-[9px] font-medium py-0.5 rounded border transition-all ${
                                  active
                                    ? `${cfg.bg} ${cfg.color} ${cfg.border}`
                                    : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                                }`}
                              >
                                {cfg.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {filteredCatalog.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-8">No amenities match your search.</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50 rounded-b-xl">
          <span className="text-xs text-slate-500">
            {draft.length} selected
          </span>
          <button
            onClick={handleDone}
            className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
