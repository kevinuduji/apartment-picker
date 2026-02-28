import React, { useState } from 'react';
import { Budget } from '../types';
import { monthsBetween, addMonths, formatDateRange, todayISO } from '../lib/dates';

const PRESETS = [
  { label: 'Summer',      months: 3 },
  { label: 'Internship',  months: 6 },
  { label: 'School Year', months: 9 },
  { label: 'Full Year',   months: 12 },
];

interface DateRangePickerProps {
  budget: Budget;
  onRangeChange: (b: Budget) => void;
}

export default function DateRangePicker({ budget, onRangeChange }: DateRangePickerProps) {
  const [showDates, setShowDates] = useState(Boolean(budget.startDate));
  const [dateError, setDateError] = useState('');

  const { durationMonths, startDate, endDate } = budget;

  // Active preset: matches duration AND dates are set
  const activePreset = PRESETS.find(p => p.months === durationMonths && startDate && endDate);

  function applyPreset(months: number) {
    const today = todayISO();
    const end = addMonths(today, months);
    onRangeChange({ durationMonths: months, startDate: today, endDate: end });
    setShowDates(true);
    setDateError('');
  }

  function handleStartChange(val: string) {
    const end = endDate ?? '';
    if (val && end && val >= end) {
      setDateError('End must be after start');
      return;
    }
    setDateError('');
    if (val && end) {
      const months = monthsBetween(val, end);
      onRangeChange({ durationMonths: months, startDate: val, endDate: end });
    } else {
      onRangeChange({ ...budget, startDate: val || undefined });
    }
  }

  function handleEndChange(val: string) {
    const start = startDate ?? '';
    if (start && val && val <= start) {
      setDateError('End must be after start');
      return;
    }
    setDateError('');
    if (start && val) {
      const months = monthsBetween(start, val);
      onRangeChange({ durationMonths: months, startDate: start, endDate: val });
    } else {
      onRangeChange({ ...budget, endDate: val || undefined });
    }
  }

  function handleCustomMonths(val: number) {
    const safe = Math.max(1, Math.min(24, val || 1));
    // Keep dates if already set; otherwise just update months
    if (startDate) {
      const end = addMonths(startDate, safe);
      onRangeChange({ durationMonths: safe, startDate, endDate: end });
    } else {
      onRangeChange({ durationMonths: safe });
    }
    setDateError('');
  }

  const summaryText = startDate && endDate
    ? `${durationMonths} month${durationMonths !== 1 ? 's' : ''} · ${formatDateRange(startDate, endDate)}`
    : `${durationMonths} month${durationMonths !== 1 ? 's' : ''}`;

  return (
    <div className="space-y-2">
      {/* Preset pills */}
      <div className="flex flex-wrap gap-1">
        {PRESETS.map(p => (
          <button
            key={p.months}
            type="button"
            onClick={() => applyPreset(p.months)}
            className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
              activePreset?.months === p.months
                ? 'bg-blue-600 text-white border-blue-600 font-medium'
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-600'
            }`}
          >
            {p.label} · {p.months}mo
          </button>
        ))}
      </div>

      {/* Toggle for date inputs */}
      {!showDates && (
        <button
          type="button"
          onClick={() => setShowDates(true)}
          className="text-[11px] text-blue-600 hover:underline"
        >
          or pick custom dates →
        </button>
      )}

      {showDates && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">Start Date</label>
              <input
                type="date"
                value={startDate ?? ''}
                onChange={e => handleStartChange(e.target.value)}
                className="input-base text-[11px] py-0.5 w-full"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">End Date</label>
              <input
                type="date"
                value={endDate ?? ''}
                onChange={e => handleEndChange(e.target.value)}
                min={startDate ?? undefined}
                className="input-base text-[11px] py-0.5 w-full"
              />
            </div>
          </div>

          {dateError && (
            <p className="text-[10px] text-red-500">{dateError}</p>
          )}

          {/* Custom months fallback */}
          {!startDate && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 shrink-0">Or custom:</span>
              <input
                type="number"
                min={1}
                max={24}
                value={durationMonths}
                onChange={e => handleCustomMonths(Number(e.target.value))}
                className="input-base text-[11px] py-0.5 w-14 text-center"
              />
              <span className="text-[11px] text-slate-500">months</span>
            </div>
          )}
        </div>
      )}

      {/* Computed summary */}
      <p className="text-[11px] text-slate-500 font-medium">{summaryText}</p>
    </div>
  );
}
