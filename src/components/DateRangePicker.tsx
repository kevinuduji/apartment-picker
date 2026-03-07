import React, { useState } from "react";
import { Budget } from "../types";
import {
  monthsBetween,
  addMonths,
  formatDateRange,
  todayISO,
} from "../lib/dates";
import { CalendarDays, Clock } from "lucide-react";

const PRESETS = [
  { label: "Summer", months: 3 },
  { label: "Internship", months: 6 },
  { label: "School Year", months: 9 },
  { label: "Full Year", months: 12 },
];

interface DateRangePickerProps {
  budget: Budget;
  onRangeChange: (b: Budget) => void;
}

export default function DateRangePicker({
  budget,
  onRangeChange,
}: DateRangePickerProps) {
  const [showDates, setShowDates] = useState(Boolean(budget.startDate));
  const [dateError, setDateError] = useState("");

  const { durationMonths, startDate, endDate } = budget;

  // Active preset: matches duration AND dates are set
  const activePreset = PRESETS.find(
    (p) => p.months === durationMonths && startDate && endDate,
  );

  function applyPreset(months: number) {
    const today = todayISO();
    const end = addMonths(today, months);
    onRangeChange({ durationMonths: months, startDate: today, endDate: end });
    setShowDates(true);
    setDateError("");
  }

  function handleStartChange(val: string) {
    const end = endDate ?? "";
    if (val && end && val >= end) {
      setDateError("End must be after start");
      return;
    }
    setDateError("");
    if (val && end) {
      const months = monthsBetween(val, end);
      onRangeChange({ durationMonths: months, startDate: val, endDate: end });
    } else {
      onRangeChange({ ...budget, startDate: val || undefined });
    }
  }

  function handleEndChange(val: string) {
    const start = startDate ?? "";
    if (start && val && val <= start) {
      setDateError("End must be after start");
      return;
    }
    setDateError("");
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
    setDateError("");
  }

  const summaryText =
    startDate && endDate
      ? `${durationMonths} month${durationMonths !== 1 ? "s" : ""} · ${formatDateRange(startDate, endDate)}`
      : `${durationMonths} month${durationMonths !== 1 ? "s" : ""}`;

  return (
    <div className="space-y-4">
      {/* Preset pills */}
      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.months}
            type="button"
            onClick={() => applyPreset(p.months)}
            className={`text-[11px] px-3 py-1.5 rounded-lg border transition-all duration-200 text-left flex flex-col gap-0.5 ${
              activePreset?.months === p.months
                ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-200 font-semibold translate-y-[-1px]"
                : "bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300 hover:bg-blue-50/50"
            }`}
          >
            <span
              className={
                activePreset?.months === p.months
                  ? "text-blue-100 font-medium"
                  : "text-slate-400"
              }
            >
              {p.label}
            </span>
            <span className="text-xs">{p.months} months</span>
          </button>
        ))}
      </div>

      {/* Toggle for date inputs */}
      {!showDates && (
        <button
          type="button"
          onClick={() => setShowDates(true)}
          className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 hover:text-blue-700 transition-colors pl-1"
        >
          <CalendarDays size={13} />
          Pick custom dates →
        </button>
      )}

      {showDates && (
        <div className="space-y-3 p-3 bg-slate-50/50 rounded-xl border border-slate-100 border-dashed">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-tight block ml-0.5">
                Start Date
              </label>
              <input
                type="date"
                value={startDate ?? ""}
                onChange={(e) => handleStartChange(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg text-xs py-1.5 px-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-tight block ml-0.5">
                End Date
              </label>
              <input
                type="date"
                value={endDate ?? ""}
                onChange={(e) => handleEndChange(e.target.value)}
                min={startDate ?? undefined}
                className="w-full bg-white border border-slate-200 rounded-lg text-xs py-1.5 px-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              />
            </div>
          </div>

          {dateError && (
            <p className="text-[10px] text-red-500 font-medium px-1 flex items-center gap-1">
              <span className="w-1 h-1 bg-red-500 rounded-full" />
              {dateError}
            </p>
          )}

          {/* Custom months fallback */}
          {!startDate && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-slate-500 shrink-0">
                Or custom months:
              </span>
              <input
                type="number"
                min={1}
                max={24}
                value={durationMonths}
                onChange={(e) => handleCustomMonths(Number(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg text-xs py-1 px-2 w-14 text-center focus:ring-2 focus:ring-blue-500/20 outline-none"
              />
            </div>
          )}
        </div>
      )}

      {/* Computed summary */}
      <div className="flex items-center gap-2 px-1 pt-1 opacity-80">
        <Clock size={12} className="text-slate-400" />
        <p className="text-[11px] text-slate-600 font-bold">{summaryText}</p>
      </div>
    </div>
  );
}
