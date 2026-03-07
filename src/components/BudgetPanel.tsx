import type { Listing, Budget } from "../types";
import DateRangePicker from "./DateRangePicker";
import { monthsBetween, formatDateRange } from "../lib/dates";
import {
  Calendar,
  DollarSign,
  TrendingUp,
  Wallet,
  Clock,
  ChevronRight,
  Info,
  CalendarDays,
} from "lucide-react";

interface BudgetPanelProps {
  listings: Listing[];
  budget: Budget;
  onBudgetChange: (b: Budget) => void;
  onListingFinanceUpdate: (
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
  ) => void;
  onEditListing: (id: string) => void;
}

// ── Pure computation helper (also exported for ComparisonView table column) ──
export function computeTotal(listing: Listing, budget: Budget): number {
  const start = listing.startDate || budget.startDate;
  const end = listing.endDate || budget.endDate;

  let durationMonths = budget.durationMonths;
  if (start && end) {
    durationMonths = monthsBetween(start, end);
  }

  const utils = listing.utilitiesMonthly ?? 0;
  const deposit = listing.price * (listing.depositMonths ?? 1);
  const broker = listing.price * (listing.brokerFeeMonths ?? 0);
  return (listing.price + utils) * durationMonths + deposit + broker;
}

function fmt(n: number) {
  return "$" + n.toLocaleString();
}

export default function BudgetPanel({
  listings,
  budget,
  onBudgetChange,
  onListingFinanceUpdate,
  onEditListing,
}: BudgetPanelProps) {
  const { durationMonths, startDate, endDate } = budget;

  // ── Projection: sort listings cheapest → most expensive ──
  const ranked = [...listings]
    .map((l) => ({ listing: l, total: computeTotal(l, budget) }))
    .sort((a, b) => a.total - b.total);

  const cheapest = ranked[0]?.total ?? 0;
  const priciest = ranked[ranked.length - 1]?.total ?? 0;
  const savings = priciest - cheapest;

  return (
    <div className="flex flex-col h-full bg-slate-50/50">
      <div className="p-4 space-y-6 overflow-y-auto">
        {/* ── Section 1: Duration ── */}
        <section className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
              <Calendar size={16} />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">
              Budget Period
            </h3>
          </div>
          <DateRangePicker budget={budget} onRangeChange={onBudgetChange} />
        </section>

        {/* ── Section 2: Per-Listing Inputs ── */}
        {listings.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
                <DollarSign size={16} />
              </div>
              <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
                Per-Listing Costs
              </h3>
            </div>

            <div className="space-y-3">
              {listings.map((l) => (
                <div
                  key={l.id}
                  className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm hover:border-blue-200 transition-colors group"
                >
                  {/* Name + rent - Clickable to edit */}
                  <div
                    className="flex items-start justify-between mb-4 pb-3 border-b border-slate-50 cursor-pointer hover:bg-slate-50/50 -mx-4 px-4 transition-colors"
                    onClick={() => onEditListing(l.id)}
                  >
                    <div className="min-w-0 pr-2">
                      <span className="text-sm font-bold text-slate-900 truncate block group-hover:text-blue-600 transition-colors">
                        {l.name}
                      </span>
                      <span className="text-[12px] text-slate-500 font-medium">
                        {fmt(l.price)} / month ({fmt(computeTotal(l, budget))}{" "}
                        total)
                      </span>
                    </div>
                  </div>

                  {/* Grid of inputs */}
                  <div className="grid grid-cols-1 gap-y-3">
                    {/* Utilities & Deposit */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight">
                          Util/mo
                        </label>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                            $
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={l.utilitiesMonthly ?? ""}
                            onChange={(e) =>
                              onListingFinanceUpdate(l.id, {
                                utilitiesMonthly: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 pl-6 pr-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight">
                          Deposit
                        </label>
                        <select
                          value={l.depositMonths ?? 1}
                          onChange={(e) =>
                            onListingFinanceUpdate(l.id, {
                              depositMonths: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                        >
                          <option value={0}>$0</option>
                          <option value={1}>1 mo</option>
                          <option value={2}>2 mo</option>
                        </select>
                      </div>
                    </div>

                    {/* Broker & Custom Dates Toggle */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight">
                          Broker Fee
                        </label>
                        <select
                          value={l.brokerFeeMonths ?? 0}
                          onChange={(e) =>
                            onListingFinanceUpdate(l.id, {
                              brokerFeeMonths: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                        >
                          <option value={0}>$0</option>
                          <option value={1}>1 mo</option>
                        </select>
                      </div>
                      <div className="flex items-end">
                        <button
                          onClick={() => {
                            if (l.startDate || l.endDate) {
                              onListingFinanceUpdate(l.id, {
                                startDate: undefined,
                                endDate: undefined,
                              });
                            } else {
                              onListingFinanceUpdate(l.id, {
                                startDate: budget.startDate,
                                endDate: budget.endDate,
                              });
                            }
                          }}
                          className={`w-full flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg border text-[10px] font-semibold transition-all ${
                            l.startDate || l.endDate
                              ? "bg-blue-50 border-blue-200 text-blue-600"
                              : "bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300"
                          }`}
                        >
                          <CalendarDays size={12} />
                          {l.startDate || l.endDate
                            ? "Custom Dates"
                            : "Own Dates?"}
                        </button>
                      </div>
                    </div>

                    {/* Individual Dates Inputs (Conditional) */}
                    {(l.startDate || l.endDate) && (
                      <div className="pt-3 border-t border-slate-50 space-y-2">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase">
                              Start Date
                            </label>
                            <input
                              type="date"
                              value={l.startDate ?? ""}
                              onChange={(e) =>
                                onListingFinanceUpdate(l.id, {
                                  startDate: e.target.value || undefined,
                                })
                              }
                              className="w-full bg-blue-50/30 border border-blue-100 rounded-lg text-[10px] py-1.5 px-2 outline-none focus:border-blue-400"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase">
                              End Date
                            </label>
                            <input
                              type="date"
                              value={l.endDate ?? ""}
                              onChange={(e) =>
                                onListingFinanceUpdate(l.id, {
                                  endDate: e.target.value || undefined,
                                })
                              }
                              min={l.startDate ?? undefined}
                              className="w-full bg-blue-50/30 border border-blue-100 rounded-lg text-[10px] py-1.5 px-2 outline-none focus:border-blue-400"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Section 3: Projection Summary ── */}
        {listings.length > 0 && (
          <section className="bg-slate-900 rounded-2xl p-5 shadow-xl text-white">
            <div className="flex items-center gap-2 mb-6">
              <div className="p-1.5 bg-white/10 rounded-lg text-white">
                <TrendingUp size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-widest">
                Cost Projection
              </h3>
            </div>

            <div className="space-y-5">
              {ranked.map(({ listing: l, total }, i) => {
                const utils = l.utilitiesMonthly ?? 0;
                const deposit = l.price * (l.depositMonths ?? 1);
                const broker = l.price * (l.brokerFeeMonths ?? 0);
                const isFirst = i === 0;
                const isLast = i === ranked.length - 1 && ranked.length > 1;

                const start = l.startDate || startDate;
                const end = l.endDate || endDate;
                let lDuration = durationMonths;
                if (start && end) {
                  lDuration = monthsBetween(start, end);
                }

                const monthlyStr =
                  utils > 0 ? `${fmt(l.price + utils)}` : fmt(l.price);
                const breakdownParts = [`${monthlyStr} × ${lDuration} mo`];
                if (deposit > 0) breakdownParts.push(`+ ${fmt(deposit)}`);
                if (broker > 0) breakdownParts.push(`+ ${fmt(broker)}`);

                return (
                  <div
                    key={l.id}
                    className={`relative group ${isFirst ? "pb-2" : ""}`}
                  >
                    <div className="flex items-end justify-between mb-1">
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2 mb-0.5">
                          {isFirst && (
                            <span className="px-1.5 py-0.5 bg-green-500 text-[8px] font-black uppercase rounded shadow-sm text-white">
                              Best
                            </span>
                          )}
                          <span className="text-xs font-medium text-slate-300 truncate">
                            {l.name}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-mono">
                          {breakdownParts.join(" ")}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`text-lg font-mono font-bold ${isFirst ? "text-green-400 mt-1" : isLast ? "text-red-400" : "text-slate-100"}`}
                        >
                          {fmt(total)}
                        </span>
                      </div>
                    </div>
                    {isFirst && ranked.length > 1 && (
                      <div className="absolute -bottom-1 left-0 right-0 h-px bg-white/5" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Savings Alert */}
            {ranked.length >= 2 && (
              <div className="mt-8 p-4 bg-blue-600 rounded-xl shadow-lg shadow-blue-900/20 translate-y-2">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-500 rounded-lg shrink-0">
                    <Info size={16} />
                  </div>
                  <div>
                    <p className="text-xs text-blue-100">Potential Savings</p>
                    <p className="text-lg font-bold">Save {fmt(savings)}</p>
                    <p className="text-[10px] text-blue-200 mt-1">
                      Choose {ranked[0].listing.name} over the most expensive
                      option.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Empty state */}
        {listings.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="p-4 bg-slate-100 rounded-full text-slate-400 mb-4">
              <Wallet size={32} />
            </div>
            <p className="text-sm font-medium text-slate-800">
              No Listings Added
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Add some apartments to start comparing total costs including
              utilities and fees.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
