import React from 'react';
import { X } from 'lucide-react';
import { AmenityItem } from '../types';
import { getAmenityLabel, RATING_CONFIG } from '../lib/amenities';

interface AmenityChipProps {
  item: AmenityItem;
  compact?: boolean;   // show only first word of label (for table cells)
  onRemove?: () => void;
}

export default function AmenityChip({ item, compact = false, onRemove }: AmenityChipProps) {
  const label = getAmenityLabel(item.id);
  const displayLabel = compact ? label.split(/[\s/]/)[0] : label;

  let bg = 'bg-gray-100';
  let text = 'text-gray-600';
  let border = 'border-gray-200';
  let suffix = '';

  if (item.rating && RATING_CONFIG[item.rating]) {
    const cfg = RATING_CONFIG[item.rating];
    bg = cfg.bg;
    text = cfg.color;
    border = cfg.border;
    suffix = ` · ${cfg.label}`;
  }

  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium border ${bg} ${text} ${border} whitespace-nowrap`}
    >
      {displayLabel}{!compact && suffix}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 opacity-60 hover:opacity-100"
          aria-label={`Remove ${label}`}
        >
          <X size={9} />
        </button>
      )}
    </span>
  );
}
