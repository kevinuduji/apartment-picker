import { useState } from 'react';
import {
  Plus,
  Home,
  LogOut,
  MoreVertical,
  Edit2,
  Trash2,
  Clock,
  LayoutGrid,
  CheckCircle2,
} from 'lucide-react';
import type { Comparison, User } from '../types';

interface DashboardProps {
  comparisons: Comparison[];
  user: User;
  onOpenComparison: (id: string) => void;
  onNewComparison: () => void;
  onRenameComparison: (id: string, name: string) => void;
  onDeleteComparison: (id: string) => void;
  onLogout: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getTopScore(comparison: Comparison): number | null {
  const scores = comparison.listings
    .map((l) => l.weightedTotal ?? 0)
    .filter((s) => s > 0);
  if (scores.length === 0) return null;
  return Math.round(Math.max(...scores));
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 75
      ? 'bg-green-100 text-green-700'
      : score >= 50
      ? 'bg-yellow-100 text-yellow-700'
      : 'bg-red-100 text-red-700';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${color}`}>
      <CheckCircle2 size={10} />
      Top {score}
    </span>
  );
}

function CardMenu({
  comparisonId,
  name,
  onRename,
  onDelete,
}: {
  comparisonId: string;
  name: string;
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(name);

  function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== name) onRename(comparisonId, trimmed);
    setRenaming(false);
    setOpen(false);
  }

  if (renaming) {
    return (
      <form
        onSubmit={handleRenameSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex items-center gap-1"
      >
        <input
          autoFocus
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onBlur={() => setRenaming(false)}
          className="input-base text-xs py-0.5 px-1.5 w-32"
        />
        <button
          type="submit"
          className="text-xs px-2 py-0.5 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Save
        </button>
      </form>
    );
  }

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setOpen(!open)}
        className="p-1 rounded hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors"
      >
        <MoreVertical size={14} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-6 z-20 bg-white border border-slate-200 rounded-lg shadow-lg py-1 min-w-[130px]">
            <button
              onClick={() => {
                setRenaming(true);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-[12px] text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <Edit2 size={12} /> Rename
            </button>
            <button
              onClick={() => {
                onDelete(comparisonId);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-[12px] text-red-600 hover:bg-red-50 flex items-center gap-2"
            >
              <Trash2 size={12} /> Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Dashboard({
  comparisons,
  user,
  onOpenComparison,
  onNewComparison,
  onRenameComparison,
  onDeleteComparison,
  onLogout,
}: DashboardProps) {
  const sortedComparisons = [...comparisons].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* ── Sidebar ── */}
      <aside className="w-56 bg-white border-r border-slate-200 flex flex-col shrink-0">
        {/* Logo */}
        <div className="px-4 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <Home size={14} className="text-white" />
            </div>
            <span className="font-bold text-slate-800 text-[15px] tracking-tight">NestIQ</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5 pl-9">Decision intelligence for renters</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 overflow-y-auto">
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-2 mb-1.5">
            Comparisons
          </p>
          {sortedComparisons.length === 0 ? (
            <p className="text-[11px] text-slate-400 px-2 py-2">No comparisons yet</p>
          ) : (
            sortedComparisons.map((c) => (
              <button
                key={c.id}
                onClick={() => onOpenComparison(c.id)}
                className="nav-item w-full text-left mb-0.5"
              >
                <LayoutGrid size={12} className="shrink-0 text-slate-400" />
                <span className="truncate">{c.name}</span>
              </button>
            ))
          )}
        </nav>

        {/* User */}
        <div className="border-t border-slate-100 px-3 py-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-[11px] font-bold shrink-0">
              {user.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-slate-800 truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <LogOut size={11} /> Sign out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-[17px] font-bold text-slate-800">My Comparisons</h1>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {comparisons.length === 0
                ? 'No comparisons yet — create one to get started'
                : `${comparisons.length} comparison${comparisons.length !== 1 ? 's' : ''}`}
            </p>
          </div>
          <button
            onClick={onNewComparison}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium rounded-lg transition-colors shadow-sm"
          >
            <Plus size={15} />
            New Comparison
          </button>
        </div>

        <div className="px-8 py-6">
          {/* Empty State */}
          {comparisons.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-100 flex items-center justify-center mb-5">
                <LayoutGrid size={28} className="text-blue-600" />
              </div>
              <h2 className="text-[16px] font-bold text-slate-800 mb-2">
                Create your first comparison
              </h2>
              <p className="text-[13px] text-slate-500 max-w-sm mb-6">
                Add apartments you're considering, set your priorities, and let AI rank them for
                you.
              </p>
              <button
                onClick={onNewComparison}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium rounded-lg transition-colors shadow-sm"
              >
                <Plus size={15} />
                New Comparison
              </button>
            </div>
          ) : (
            /* Cards Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {sortedComparisons.map((c) => {
                const topScore = getTopScore(c);
                const hasAI = !!c.aiRecommendation;

                return (
                  <div
                    key={c.id}
                    onClick={() => onOpenComparison(c.id)}
                    className="bg-white border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group animate-fadeIn"
                  >
                    {/* Card header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                        <LayoutGrid size={17} className="text-blue-600" />
                      </div>
                      <CardMenu
                        comparisonId={c.id}
                        name={c.name}
                        onRename={onRenameComparison}
                        onDelete={onDeleteComparison}
                      />
                    </div>

                    {/* Name */}
                    <h3 className="font-semibold text-[13px] text-slate-800 mb-1 leading-tight group-hover:text-blue-700 transition-colors">
                      {c.name}
                    </h3>

                    {/* Meta row */}
                    <div className="flex items-center gap-2 flex-wrap mb-3">
                      <span className="text-[11px] text-slate-500">
                        {c.listings.length} listing{c.listings.length !== 1 ? 's' : ''}
                      </span>
                      {topScore !== null && <ScoreBadge score={topScore} />}
                      {hasAI && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-medium">
                          AI ✓
                        </span>
                      )}
                    </div>

                    {/* Listing previews */}
                    {c.listings.length > 0 && (
                      <div className="space-y-1 mb-3">
                        {c.listings.slice(0, 3).map((l) => (
                          <div key={l.id} className="flex items-center justify-between">
                            <span className="text-[11px] text-slate-600 truncate max-w-[130px]">
                              {l.name}
                            </span>
                            <span className="text-[11px] text-slate-400 shrink-0">
                              ${l.price.toLocaleString()}/mo
                            </span>
                          </div>
                        ))}
                        {c.listings.length > 3 && (
                          <p className="text-[10px] text-slate-400">
                            +{c.listings.length - 3} more
                          </p>
                        )}
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                      <Clock size={9} />
                      <span>Updated {formatDate(c.updatedAt)}</span>
                    </div>
                  </div>
                );
              })}

              {/* New comparison card */}
              <button
                onClick={onNewComparison}
                className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center gap-2 hover:border-blue-300 hover:bg-blue-50 transition-all min-h-[160px] cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-blue-100 flex items-center justify-center transition-colors">
                  <Plus size={18} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                </div>
                <span className="text-[12px] font-medium text-slate-400 group-hover:text-blue-600 transition-colors">
                  New Comparison
                </span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
