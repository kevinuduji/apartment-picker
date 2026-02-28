import React from 'react';
import type { Listing, Budget } from '../types';
import DateRangePicker from './DateRangePicker';
import { formatDateRange } from '../lib/dates';

interface BudgetPanelProps {
  listings: Listing[];
  budget: Budget;
  onBudgetChange: (b: Budget) => void;
  onListingFinanceUpdate: (
    id: string,
    patch: Partial<Pick<Listing, 'utilitiesMonthly' | 'depositMonths' | 'brokerFeeMonths'>>
  ) => void;
}

// ── Pure computation helper (also exported for ComparisonView table column) ──
export function computeTotal(listing: Listing, durationMonths: number): number {
  const utils = listing.utilitiesMonthly ?? 0;
  const deposit = listing.price * (listing.depositMonths ?? 1);
  const broker = listing.price * (listing.brokerFeeMonths ?? 0);
  return (listing.price + utils) * durationMonths + deposit + broker;
}

function fmt(n: number) {
  return '$' + n.toLocaleString();
}

export default function BudgetPanel({
  listings,
  budget,
  onBudgetChange,
  onListingFinanceUpdate,
}: BudgetPanelProps) {
  const { durationMonths, startDate, endDate } = budget;

  // ── Projection: sort listings cheapest → most expensive ──
  const ranked = [...listings]
    .map((l) => ({ listing: l, total: computeTotal(l, durationMonths) }))
    .sort((a, b) => a.total - b.total);

  const cheapest = ranked[0]?.total ?? 0;
  const priciest = ranked[ranked.length - 1]?.total ?? 0;
  const savings = priciest - cheapest;

  return (
    <div className="p-4 space-y-0">
      {/* ── Section 1: Duration ── */}
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
          Budget Period
        </p>
        <DateRangePicker budget={budget} onRangeChange={onBudgetChange} />
      </div>

      {/* ── Section 2: Per-Listing Inputs ── */}
      {listings.length > 0 && (
        <div className="border-t border-slate-100 mt-4 pt-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Per-Listing Costs
          </p>
          <div className="space-y-2">
            {listings.map((l) => (
              <div
                key={l.id}
                className="border border-slate-100 rounded-lg p-2.5 bg-white space-y-1.5"
              >
                {/* Name + rent */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-800 truncate max-w-[120px]">
                    {l.name}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0 ml-1">
                    {fmt(l.price)}/mo
                  </span>
                </div>

                {/* Utilities */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Utilities/mo</span>
                  <div className="relative flex items-center">
                    <span className="absolute left-1.5 text-[11px] text-slate-400 pointer-events-none">$</span>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={l.utilitiesMonthly ?? ''}
                      onChange={(e) =>
                        onListingFinanceUpdate(l.id, {
                          utilitiesMonthly: Number(e.target.value) || 0,
                        })
                      }
                      className="input-base text-[11px] py-0.5 pl-4 pr-1 w-20 text-right"
                    />
                  </div>
                </div>

                {/* Deposit */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Deposit</span>
                  <select
                    value={l.depositMonths ?? 1}
                    onChange={(e) =>
                      onListingFinanceUpdate(l.id, { depositMonths: Number(e.target.value) })
                    }
                    className="input-base text-[11px] py-0.5 w-28"
                  >
                    <option value={0}>None ($0)</option>
                    <option value={1}>1 month ({fmt(l.price)})</option>
                    <option value={2}>2 months ({fmt(l.price * 2)})</option>
                  </select>
                </div>

                {/* Broker fee */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Broker fee</span>
                  <select
                    value={l.brokerFeeMonths ?? 0}
                    onChange={(e) =>
                      onListingFinanceUpdate(l.id, { brokerFeeMonths: Number(e.target.value) })
                    }
                    className="input-base text-[11px] py-0.5 w-28"
                  >
                    <option value={0}>None ($0)</option>
                    <option value={1}>1 month ({fmt(l.price)})</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Section 3: Projection Summary ── */}
      {listings.length > 0 && (
        <div className="border-t border-slate-100 mt-4 pt-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Total Cost Projection
          </p>

          <div className="space-y-2">
            {ranked.map(({ listing: l, total }, i) => {
              const utils = l.utilitiesMonthly ?? 0;
              const deposit = l.price * (l.depositMonths ?? 1);
              const broker = l.price * (l.brokerFeeMonths ?? 0);
              const isFirst = i === 0;
              const isLast = i === ranked.length - 1 && ranked.length > 1;
              const totalColor = isFirst
                ? 'text-green-700'
                : isLast
                ? 'text-red-600'
                : 'text-slate-800';

              const monthlyStr = utils > 0 ? `(${fmt(l.price)} + ${fmt(utils)})` : fmt(l.price);
              const parts: string[] = [`${monthlyStr} × ${durationMonths}mo`];
              if (deposit > 0) parts.push(`${fmt(deposit)} dep`);
              if (broker > 0) parts.push(`${fmt(broker)} broker`);
              const breakdown = parts.join(' + ');

              return (
                <div key={l.id} className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-mono w-5 shrink-0">#{i + 1}</span>
                    <span className="text-[11px] text-slate-700 truncate flex-1">{l.name}</span>
                    <span className={`text-[12px] font-mono font-semibold shrink-0 ${totalColor}`}>
                      {fmt(total)}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 pl-6 leading-tight">{breakdown}</p>
                </div>
              );
            })}
          </div>

          {/* Footer summary */}
          {ranked.length >= 2 && (
            <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-0.5">
              <p className="text-[11px] text-slate-500">
                Over{' '}
                <span className="font-medium text-slate-700">
                  {startDate && endDate
                    ? formatDateRange(startDate, endDate)
                    : `${durationMonths} months`}
                </span>
              </p>
              <p className="text-[11px] text-slate-500">
                <span className="text-green-700 font-medium">Cheapest:</span> {fmt(cheapest)}
                {' · '}
                <span className="text-red-600 font-medium">Most expensive:</span> {fmt(priciest)}
              </p>
              <p className="text-[11px] text-blue-600 font-medium">
                Best choice saves you {fmt(savings)}
              </p>
            </div>
          )}

          {ranked.length === 1 && (
            <p className="text-[10px] text-slate-400 mt-2">
              Add more listings to compare costs.
            </p>
          )}
        </div>
      )}

      {/* Empty state */}
      {listings.length === 0 && (
        <div className="border-t border-slate-100 mt-4 pt-4">
          <p className="text-[11px] text-slate-400 text-center py-4">
            Add listings to start calculating costs.
          </p>
        </div>
      )}
    </div>
  );
}
