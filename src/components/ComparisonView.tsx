import React, { useState } from 'react';
import {
  Plus, Trash2, ExternalLink, ChevronDown, ChevronUp,
  BarChart3, Sparkles, ArrowLeft, Calculator, Users, Pencil
} from 'lucide-react';
import { Comparison, Listing, Weights, AIRecommendation, Budget, Roommate, ListingRoommateData } from '../types';
import { computeScores, scoreBarColor } from '../lib/scoring';
import WeightPanel from './WeightPanel';
import AIPanel from './AIPanel';
import BudgetPanel, { computeTotal } from './BudgetPanel';
import RoommatePanel from './RoommatePanel';
import AddListingModal from './AddListingModal';
import EditListingModal from './EditListingModal';
import AmenityChip from './AmenityChip';

interface ComparisonViewProps {
  comparison: Comparison;
  onUpdate: (updated: Comparison) => void;
  onBack: () => void;
}

type RightPanel = 'weights' | 'ai' | 'budget' | 'roommates';

const COLUMNS = [
  { key: 'name',           label: 'Name',        width: 180 },
  { key: 'price',          label: 'Rent/mo',     width: 90 },
  { key: 'neighborhood',   label: 'Neighborhood', width: 120 },
  { key: 'sqft',           label: 'Sqft',        width: 70 },
  { key: 'bedrooms',       label: 'Bed/Bath',    width: 80 },
  { key: 'commuteMinutes', label: 'Commute',     width: 80 },
  { key: 'safetyScore',    label: 'Safety',      width: 70 },
  { key: 'amenities',      label: 'Amenities',   width: 160 },
  { key: 'totalCost',      label: 'Total Cost',  width: 90 },
  { key: 'weightedTotal',  label: 'Score',       width: 70 },
];

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="score-bar w-full">
      <div className={`score-bar-fill ${color}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export default function ComparisonView({ comparison, onUpdate, onBack }: ComparisonViewProps) {
  const [rightPanel, setRightPanel] = useState<RightPanel>('ai');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<string>('weightedTotal');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const listings = comparison.listings;
  const weights = comparison.weights;

  // ── Handlers ──────────────────────────────────────────────

  function updateWeights(w: Weights) {
    const recomputed = computeScores(listings, w);
    onUpdate({ ...comparison, weights: w, listings: recomputed, updatedAt: new Date().toISOString() });
  }

  function handleRecommendationUpdate(rec: AIRecommendation) {
    onUpdate({ ...comparison, aiRecommendation: rec, updatedAt: new Date().toISOString() });
  }

  function handleBudgetChange(budget: Budget) {
    onUpdate({ ...comparison, budget, updatedAt: new Date().toISOString() });
  }

  function handleListingFinanceUpdate(
    id: string,
    patch: Partial<Pick<Listing, 'utilitiesMonthly' | 'depositMonths' | 'brokerFeeMonths'>>
  ) {
    const updated = listings.map(l => l.id === id ? { ...l, ...patch } : l);
    onUpdate({ ...comparison, listings: updated, updatedAt: new Date().toISOString() });
  }

  function handleAddListing(listing: Listing) {
    const newListings = computeScores([...listings, listing], weights);
    onUpdate({ ...comparison, listings: newListings, updatedAt: new Date().toISOString() });
  }

  function handleRemoveListing(id: string) {
    const newListings = computeScores(listings.filter(l => l.id !== id), weights);
    onUpdate({ ...comparison, listings: newListings, updatedAt: new Date().toISOString() });
    if (selectedId === id) setSelectedId(null);
    if (editingListingId === id) setEditingListingId(null);
  }

  function handleUpdateListing(updated: Listing) {
    const newListings = computeScores(
      listings.map(l => l.id === updated.id ? updated : l),
      weights
    );
    onUpdate({ ...comparison, listings: newListings, updatedAt: new Date().toISOString() });
  }

  function handleRoommatesChange(roommates: Roommate[]) {
    onUpdate({ ...comparison, roommates, updatedAt: new Date().toISOString() });
  }

  function handleRoommateDataChange(roommateData: Record<string, ListingRoommateData>) {
    onUpdate({ ...comparison, roommateData, updatedAt: new Date().toISOString() });
  }

  function handleSort(key: string) {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(key !== 'weightedTotal' && key !== 'totalCost'); }
  }

  const budgetMonths = comparison.budget?.durationMonths ?? 3;

  const sorted = [...listings].sort((a, b) => {
    if (sortKey === 'totalCost') {
      const at = computeTotal(a, budgetMonths);
      const bt = computeTotal(b, budgetMonths);
      return sortAsc ? at - bt : bt - at;
    }
    const av: unknown = a[sortKey as keyof Listing];
    const bv: unknown = b[sortKey as keyof Listing];
    if (typeof av === 'string' && typeof bv === 'string') {
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    }
    return sortAsc
      ? ((av as number) || 0) - ((bv as number) || 0)
      : ((bv as number) || 0) - ((av as number) || 0);
  });

  // ── Cell renderers ─────────────────────────────────────────

  function renderCell(listing: Listing, key: string) {
    switch (key) {
      case 'name':
        return (
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="truncate font-medium text-gray-900">{listing.name}</span>
            {listing.url && !listing.url.startsWith('manual://') && (
              <a href={listing.url} target="_blank" rel="noopener noreferrer"
                className="flex-shrink-0 text-gray-400 hover:text-blue-500 transition-colors"
                onClick={e => e.stopPropagation()}>
                <ExternalLink size={10} />
              </a>
            )}
          </div>
        );
      case 'price':
        return <span className="font-mono">${listing.price.toLocaleString()}</span>;
      case 'neighborhood':
        return <span className="truncate">{listing.neighborhood}</span>;
      case 'sqft':
        return listing.sqft
          ? <span className="font-mono">{listing.sqft.toLocaleString()}</span>
          : <span className="text-gray-300">—</span>;
      case 'bedrooms':
        return <span>{listing.bedrooms === 0 ? 'Studio' : `${listing.bedrooms}BR`} / {listing.bathrooms}BA</span>;
      case 'commuteMinutes':
        return (
          <div className="space-y-1">
            <span className="font-mono">{listing.commuteMinutes}m</span>
            {listing.scores && (
              <ScoreBar value={listing.scores.commute} color={scoreBarColor(listing.scores.commute)} />
            )}
          </div>
        );
      case 'safetyScore':
        return (
          <div className="space-y-1">
            <span className="font-mono">{listing.safetyScore}/10</span>
            {listing.scores && (
              <ScoreBar value={listing.scores.safety} color={scoreBarColor(listing.scores.safety)} />
            )}
          </div>
        );
      case 'amenities':
        return (
          <div className="flex flex-wrap gap-0.5">
            {listing.amenities.slice(0, 3).map(a => (
              <AmenityChip key={a.id} item={a} compact />
            ))}
            {listing.amenities.length > 3 && (
              <span className="inline-block text-gray-400 text-[10px] px-1 py-0.5">
                +{listing.amenities.length - 3}
              </span>
            )}
            {listing.amenities.length === 0 && <span className="text-gray-300">—</span>}
          </div>
        );
      case 'totalCost': {
        const total = computeTotal(listing, budgetMonths);
        return (
          <div className="space-y-0.5">
            <span className="font-mono text-xs text-slate-700">${total.toLocaleString()}</span>
            <p className="text-[9px] text-slate-400">{budgetMonths}mo total</p>
          </div>
        );
      }
      case 'weightedTotal': {
        const score = listing.weightedTotal ?? 0;
        return (
          <div className="space-y-1">
            <span className={`score-pill ${score >= 75 ? 'high' : score >= 50 ? 'mid' : 'low'}`}>
              {Math.round(score)}
            </span>
            <ScoreBar value={score} color={scoreBarColor(score)} />
          </div>
        );
      }
      default:
        return null;
    }
  }

  const SortIcon = ({ col }: { col: string }) => {
    if (sortKey !== col) return null;
    return sortAsc
      ? <ChevronUp size={10} className="ml-0.5 text-blue-500" />
      : <ChevronDown size={10} className="ml-0.5 text-blue-500" />;
  };

  const editingListing = editingListingId
    ? listings.find(l => l.id === editingListingId) ?? null
    : null;

  // ── Render ─────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft size={13} />
            Comparisons
          </button>
          <span className="text-gray-300">/</span>
          <span className="text-sm font-semibold text-gray-900 truncate max-w-xs">{comparison.name}</span>
          <span className="text-xs text-gray-400">{listings.length} listing{listings.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Panel toggles */}
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
            <button
              onClick={() => setRightPanel('weights')}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
                rightPanel === 'weights' ? 'bg-white shadow-sm text-gray-800 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <BarChart3 size={11} /> Weights
            </button>
            <button
              onClick={() => setRightPanel('ai')}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
                rightPanel === 'ai' ? 'bg-white shadow-sm text-gray-800 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Sparkles size={11} /> AI
            </button>
            <button
              onClick={() => setRightPanel('budget')}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
                rightPanel === 'budget' ? 'bg-white shadow-sm text-gray-800 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Calculator size={11} /> Budget
            </button>
            <button
              onClick={() => setRightPanel('roommates')}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
                rightPanel === 'roommates' ? 'bg-white shadow-sm text-gray-800 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users size={11} /> Roommates
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1 text-xs bg-blue-600 text-white font-medium px-3 py-1.5 rounded hover:bg-blue-700 transition-colors"
          >
            <Plus size={12} />
            Add Listing
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 min-h-0">
        {/* Table area */}
        <div className="flex-1 overflow-auto">
          {listings.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="text-4xl mb-3">🏠</div>
              <p className="text-sm font-medium text-gray-700 mb-1">No listings yet</p>
              <p className="text-xs text-gray-400 mb-4">Add a listing via URL or enter details manually</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-1.5 text-xs bg-blue-600 text-white font-medium px-4 py-2 rounded hover:bg-blue-700 transition-colors"
              >
                <Plus size={12} />
                Add Your First Listing
              </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  {COLUMNS.map(col => (
                    <th
                      key={col.key}
                      style={{ minWidth: col.width, maxWidth: col.width }}
                      onClick={() => handleSort(col.key)}
                      className="cursor-pointer select-none hover:bg-gray-200/50 transition-colors"
                    >
                      <div className="flex items-center">
                        {col.label}
                        <SortIcon col={col.key} />
                      </div>
                    </th>
                  ))}
                  <th style={{ width: 36 }} />
                </tr>
              </thead>
              <tbody>
                {sorted.map(listing => (
                  <tr
                    key={listing.id}
                    className={`cursor-pointer ${selectedId === listing.id ? 'selected' : ''}`}
                    onClick={() => setSelectedId(id => id === listing.id ? null : listing.id)}
                  >
                    {COLUMNS.map(col => (
                      <td
                        key={col.key}
                        style={{ minWidth: col.width, maxWidth: col.width }}
                        className={col.key === 'weightedTotal' ? 'py-2' : ''}
                      >
                        {renderCell(listing, col.key)}
                      </td>
                    ))}
                    <td className="text-center">
                      <button
                        onClick={e => { e.stopPropagation(); handleRemoveListing(listing.id); }}
                        className="p-1 rounded hover:bg-red-50 hover:text-red-500 text-gray-300 transition-colors"
                      >
                        <Trash2 size={11} />
                      </button>
                    </td>
                  </tr>
                ))}

                {/* Add row */}
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="py-2 px-4">
                    <button
                      onClick={() => setShowAddModal(true)}
                      className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-600 transition-colors group"
                    >
                      <Plus size={12} className="group-hover:text-blue-600" />
                      Add listing
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        {/* Right panel */}
        <div className="w-72 flex-shrink-0 border-l border-gray-200 bg-white overflow-y-auto">
          {rightPanel === 'weights' && (
            <WeightPanel weights={weights} onChange={updateWeights} />
          )}
          {rightPanel === 'ai' && (
            <AIPanel
              listings={listings}
              weights={weights}
              recommendation={comparison.aiRecommendation}
              onRecommendationUpdate={handleRecommendationUpdate}
            />
          )}
          {rightPanel === 'budget' && (
            <BudgetPanel
              listings={listings}
              budget={comparison.budget ?? { durationMonths: 3 }}
              onBudgetChange={handleBudgetChange}
              onListingFinanceUpdate={handleListingFinanceUpdate}
            />
          )}
          {rightPanel === 'roommates' && (
            <RoommatePanel
              listings={listings}
              roommates={comparison.roommates ?? []}
              roommateData={comparison.roommateData ?? {}}
              budgetMonths={budgetMonths}
              onRoommatesChange={handleRoommatesChange}
              onRoommateDataChange={handleRoommateDataChange}
            />
          )}
        </div>
      </div>

      {/* Expanded detail row for selected listing */}
      {selectedId && (() => {
        const listing = listings.find(l => l.id === selectedId);
        if (!listing) return null;
        const total = computeTotal(listing, budgetMonths);
        const utils = listing.utilitiesMonthly ?? 0;
        const deposit = listing.price * (listing.depositMonths ?? 1);
        const broker = listing.price * (listing.brokerFeeMonths ?? 0);
        return (
          <div className="border-t border-gray-200 bg-white px-5 py-3 flex-shrink-0 animate-fadeIn">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-sm font-semibold text-gray-900">{listing.name}</h3>
                  <span className="text-xs text-gray-400">{listing.platform}</span>
                  {listing.url && !listing.url.startsWith('manual://') && (
                    <a href={listing.url} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-blue-500 hover:text-blue-700 flex items-center gap-0.5">
                      View listing <ExternalLink size={10} />
                    </a>
                  )}
                  <button
                    onClick={() => setEditingListingId(listing.id)}
                    className="flex items-center gap-0.5 text-xs text-slate-400 hover:text-blue-600 transition-colors ml-auto"
                  >
                    <Pencil size={10} /> Edit
                  </button>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-gray-600">
                  <span><span className="font-medium text-gray-900">${listing.price.toLocaleString()}</span>/mo rent</span>
                  {utils > 0 && (
                    <span><span className="font-medium text-gray-900">+${utils.toLocaleString()}</span>/mo utilities</span>
                  )}
                  <span>{listing.location}</span>
                  {listing.sqft > 0 && <span>{listing.sqft.toLocaleString()} sqft</span>}
                  <span>{listing.commuteMinutes} min commute</span>
                  <span>{listing.safetyScore}/10 safety</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <span className="text-slate-500">
                    <span className="font-medium text-slate-800">${(listing.price + utils).toLocaleString()}</span>/mo total
                  </span>
                  {deposit > 0 && (
                    <span className="text-slate-500">
                      <span className="font-medium text-slate-800">${deposit.toLocaleString()}</span> deposit
                    </span>
                  )}
                  {broker > 0 && (
                    <span className="text-slate-500">
                      <span className="font-medium text-slate-800">${broker.toLocaleString()}</span> broker fee
                    </span>
                  )}
                  <span className="text-blue-600 font-semibold">
                    ${total.toLocaleString()} over {budgetMonths}mo
                  </span>
                </div>
                {listing.notes && (
                  <p className="mt-1.5 text-xs text-gray-500 italic">{listing.notes}</p>
                )}
                {listing.amenities.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {listing.amenities.map(a => (
                      <AmenityChip key={a.id} item={a} />
                    ))}
                  </div>
                )}
                {listing.correctionNotes && listing.correctionNotes.length > 0 && (
                  <p className="mt-1.5 text-[10px] text-yellow-600 font-medium">
                    ✎ {listing.correctionNotes.length} correction note{listing.correctionNotes.length !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="ml-3 p-1 rounded hover:bg-gray-100 text-gray-400 transition-colors"
              >
                <ChevronDown size={14} />
              </button>
            </div>
          </div>
        );
      })()}

      {/* Modals */}
      {showAddModal && (
        <AddListingModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddListing}
          weights={weights}
        />
      )}

      {editingListing && (
        <EditListingModal
          listing={editingListing}
          weights={weights}
          onSave={updated => { handleUpdateListing(updated); setEditingListingId(null); }}
          onClose={() => setEditingListingId(null)}
        />
      )}
    </div>
  );
}
