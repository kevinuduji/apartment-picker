import { useState } from "react";
import {
  Plus,
  Home,
  LogOut,
  MoreVertical,
  Edit2,
  Trash2,
  Clock,
  LayoutGrid,
} from "lucide-react";
import type { Comparison, User } from "../types";
import NewComparisonModal from "./NewComparisonModal";

interface DashboardProps {
  comparisons: Comparison[];
  user: User;
  onOpenComparison: (id: string) => void;
  onNewComparison: (name?: string) => void;
  onRenameComparison: (id: string, name: string) => void;
  onDeleteComparison: (id: string) => void;
  onLogout: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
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
  const [showNewModal, setShowNewModal] = useState(false);
  const sortedComparisons = [...comparisons].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden text-slate-800">
      {/* ── Sidebar ── */}
      <aside className="w-56 bg-white border-r border-slate-100 flex flex-col shrink-0">
        {/* Logo */}
        <div className="px-6 py-6 border-b border-transparent">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-black flex items-center justify-center">
              <Home size={12} className="text-white" />
            </div>
            <span className="font-semibold tracking-tight text-[15px]">
              NestIQ
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 py-8 overflow-y-auto">
          <p className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.1em] mb-3">
            Projects
          </p>
          {sortedComparisons.length === 0 ? (
            <p className="text-[12px] text-slate-400">No projects yet</p>
          ) : (
            <div className="space-y-1">
              {sortedComparisons.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onOpenComparison(c.id)}
                  className="w-full text-left px-3 py-2.5 rounded-md text-[13px] font-medium text-slate-600 hover:text-black hover:bg-slate-50 transition-colors flex items-center gap-2"
                >
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>
          )}
        </nav>

        {/* User */}
        <div className="px-4 py-6 mt-auto">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[12px] font-medium shrink-0">
              {user.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium truncate">{user.name}</p>
              <p className="text-[11px] text-slate-400 truncate">
                {user.email}
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-[12px] font-medium text-slate-500 hover:text-black hover:bg-slate-50 transition-colors"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 overflow-y-auto bg-slate-50/50">
        <div className="max-w-6xl mx-auto w-full px-10 py-12">
          {/* Header */}
          <div className="flex items-end justify-between mb-12">
            <div>
              <h1 className="text-3xl font-medium tracking-tight mb-2">
                Overview
              </h1>
              <p className="text-sm text-slate-500">
                {comparisons.length === 0
                  ? "Get started by creating a new project."
                  : `You have ${comparisons.length} active project${comparisons.length !== 1 ? "s" : ""}.`}
              </p>
            </div>
            <button
              onClick={() => setShowNewModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium rounded-lg transition-colors shadow-sm"
            >
              <Plus size={15} />
              New Comparison
            </button>
          </div>

          {/* Empty State */}
          {comparisons.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-center rounded-2xl border border-dashed border-slate-200 bg-white">
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-6 border border-slate-100">
                <LayoutGrid size={24} className="text-slate-400" />
              </div>
              <h2 className="text-lg font-medium mb-2">
                Create your first project
              </h2>
              <p className="text-sm text-slate-500 max-w-sm mb-8">
                Organize your options and compare them side by side.
              </p>
              <button
                onClick={() => setShowNewModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-black hover:bg-slate-800 text-white text-sm font-medium rounded-full transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus size={16} />
                Get Started
              </button>
            </div>
          ) : (
            /* Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedComparisons.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onOpenComparison(c.id)}
                  className="bg-white border border-slate-200/60 rounded-2xl p-6 cursor-pointer hover:border-black/10 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all group flex flex-col"
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-medium mb-1">{c.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Clock size={12} />
                        Updated {formatDate(c.updatedAt)}
                      </p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <CardMenu
                        comparisonId={c.id}
                        name={c.name}
                        onRename={onRenameComparison}
                        onDelete={onDeleteComparison}
                      />
                    </div>
                  </div>

                  {/* Listings summary */}
                  <div className="flex-1">
                    {c.listings.length === 0 ? (
                      <div className="h-full flex items-center text-sm text-slate-400 italic">
                        Empty project
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">
                          {c.listings.length} Option
                          {c.listings.length !== 1 ? "s" : ""}
                        </p>
                        <div className="space-y-2">
                          {c.listings.slice(0, 3).map((l) => (
                            <div
                              key={l.id}
                              className="flex items-center justify-between text-sm"
                            >
                              <span className="truncate pr-4 text-slate-700">
                                {l.name}
                              </span>
                              <span className="font-medium text-slate-900 shrink-0">
                                ${l.price.toLocaleString()}
                              </span>
                            </div>
                          ))}
                          {c.listings.length > 3 && (
                            <div className="text-xs text-slate-400 pt-2">
                              + {c.listings.length - 3} more
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showNewModal && (
          <NewComparisonModal
            defaultName={`Comparison ${comparisons.length + 1}`}
            onClose={() => setShowNewModal(false)}
            onCreate={onNewComparison}
          />
        )}
      </main>
    </div>
  );
}
