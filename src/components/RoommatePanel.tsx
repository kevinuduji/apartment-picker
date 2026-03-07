import React, { useState } from "react";
import { X, Plus, ChevronDown, ChevronRight, Pencil } from "lucide-react";
import { Listing, Roommate, Room, ListingRoommateData } from "../types";

const ROOMMATE_COLORS = [
  "#6366f1", // indigo
  "#10b981", // emerald
  "#f43f5e", // rose
  "#f59e0b", // amber
  "#3b82f6", // blue
  "#8b5cf6", // violet
  "#14b8a6", // teal
  "#f97316", // orange
];

function fmt(n: number) {
  return "$" + n.toLocaleString();
}

interface RoommatePanelProps {
  listings: Listing[];
  roommates: Roommate[];
  roommateData: Record<string, ListingRoommateData>;
  budgetMonths: number;
  onRoommatesChange: (roommates: Roommate[]) => void;
  onRoommateDataChange: (data: Record<string, ListingRoommateData>) => void;
  onEditListing: (id: string) => void;
}

export default function RoommatePanel({
  listings,
  roommates,
  roommateData,
  budgetMonths,
  onRoommatesChange,
  onRoommateDataChange,
  onEditListing,
}: RoommatePanelProps) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(ROOMMATE_COLORS[0]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedListingId, setExpandedListingId] = useState<string | null>(
    listings[0]?.id ?? null,
  );

  function addRoommate() {
    if (!newName.trim()) return;
    const id = Math.random().toString(36).slice(2, 8);
    onRoommatesChange([
      ...roommates,
      { id, name: newName.trim(), color: newColor },
    ]);
    setNewName("");
    setNewColor(
      ROOMMATE_COLORS[(roommates.length + 1) % ROOMMATE_COLORS.length],
    );
    setShowAddForm(false);
  }

  function removeRoommate(id: string) {
    onRoommatesChange(roommates.filter((r) => r.id !== id));
    const updated = { ...roommateData };
    for (const listingId of Object.keys(updated)) {
      updated[listingId] = {
        ...updated[listingId],
        rooms: updated[listingId].rooms.map((room) =>
          room.claimedBy === id ? { ...room, claimedBy: undefined } : room,
        ),
        roommateNotes: Object.fromEntries(
          Object.entries(updated[listingId].roommateNotes).filter(
            ([k]) => k !== id,
          ),
        ),
      };
    }
    onRoommateDataChange(updated);
  }

  function getListingData(listingId: string): ListingRoommateData {
    return roommateData[listingId] ?? { rooms: [], roommateNotes: {} };
  }

  function updateListingData(listingId: string, data: ListingRoommateData) {
    onRoommateDataChange({ ...roommateData, [listingId]: data });
  }

  function addRoom(listingId: string) {
    const data = getListingData(listingId);
    const id = Math.random().toString(36).slice(2, 8);
    const label = `Room ${String.fromCharCode(65 + data.rooms.length)}`;
    updateListingData(listingId, {
      ...data,
      rooms: [...data.rooms, { id, label, price: 0 }],
    });
  }

  function updateRoom(listingId: string, roomId: string, patch: Partial<Room>) {
    const data = getListingData(listingId);
    updateListingData(listingId, {
      ...data,
      rooms: data.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
    });
  }

  function removeRoom(listingId: string, roomId: string) {
    const data = getListingData(listingId);
    updateListingData(listingId, {
      ...data,
      rooms: data.rooms.filter((r) => r.id !== roomId),
    });
  }

  function updateNote(listingId: string, roommateId: string, note: string) {
    const data = getListingData(listingId);
    updateListingData(listingId, {
      ...data,
      roommateNotes: { ...data.roommateNotes, [roommateId]: note },
    });
  }

  function getRoommateCost(
    roommateId: string,
    listingId: string,
  ): number | null {
    const data = getListingData(listingId);
    const claimed = data.rooms.find((r) => r.claimedBy === roommateId);
    return claimed ? claimed.price * budgetMonths : null;
  }

  return (
    <div className="p-4 space-y-5">
      {/* ── Section 1: Roommates ── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Roommates
          </p>
          <button
            onClick={() => setShowAddForm(true)}
            className="text-[11px] text-blue-600 hover:underline flex items-center gap-0.5"
          >
            <Plus size={11} /> Add
          </button>
        </div>

        {roommates.length === 0 && !showAddForm && (
          <p className="text-[11px] text-slate-400">No roommates added yet.</p>
        )}

        <div className="flex flex-wrap gap-1.5">
          {roommates.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-full px-2 py-0.5"
            >
              <div
                className="w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-white"
                style={{ backgroundColor: r.color }}
              >
                {r.name.charAt(0).toUpperCase()}
              </div>
              <span className="text-[11px] font-medium text-slate-700">
                {r.name}
              </span>
              <button
                onClick={() => removeRoommate(r.id)}
                className="text-slate-300 hover:text-red-400 transition-colors ml-0.5"
              >
                <X size={9} />
              </button>
            </div>
          ))}
        </div>

        {showAddForm && (
          <div className="mt-2 border border-slate-200 rounded-lg p-2.5 space-y-2 bg-slate-50">
            <input
              type="text"
              placeholder="Roommate name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addRoommate()}
              className="input-base w-full text-xs py-0.5"
              autoFocus
            />
            <div className="flex flex-wrap gap-1.5">
              {ROOMMATE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className={`w-5 h-5 rounded-full border-2 transition-all ${newColor === c ? "border-slate-800 scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={addRoommate}
                disabled={!newName.trim()}
                className="text-[11px] bg-blue-600 text-white px-2.5 py-1 rounded hover:bg-blue-700 disabled:opacity-40 transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setNewName("");
                }}
                className="text-[11px] text-slate-500 px-2 py-1 hover:bg-slate-100 rounded transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Section 2: Rooms per Listing ── */}
      {listings.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Rooms
          </p>
          <div className="space-y-2">
            {listings.map((listing) => {
              const isExpanded = expandedListingId === listing.id;
              const data = getListingData(listing.id);
              const allocated = data.rooms.reduce((s, r) => s + r.price, 0);
              const diff = allocated - listing.price;

              return (
                <div
                  key={listing.id}
                  className="border border-slate-200 rounded-lg overflow-hidden"
                >
                  <button
                    className="w-full flex items-center justify-between px-3 py-2 text-left bg-slate-50 hover:bg-slate-100 transition-colors"
                    onClick={() =>
                      setExpandedListingId(isExpanded ? null : listing.id)
                    }
                  >
                    <div className="flex items-center justify-between flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isExpanded ? (
                          <ChevronDown size={11} />
                        ) : (
                          <ChevronRight size={11} />
                        )}
                        <span className="text-[11px] font-medium text-slate-700 truncate">
                          {listing.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditListing(listing.id);
                          }}
                          className="p-1 rounded hover:bg-white text-slate-400 hover:text-blue-600 transition-colors"
                          title="Edit Apartment"
                        >
                          <Pencil size={11} />
                        </button>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">
                          ${listing.price.toLocaleString()}/mo
                        </span>
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-2.5 space-y-2">
                      {data.rooms.map((room) => {
                        const takenIds = data.rooms
                          .filter((r) => r.id !== room.id && r.claimedBy)
                          .map((r) => r.claimedBy!);
                        const availableRoommates = roommates.filter(
                          (rm) => !takenIds.includes(rm.id),
                        );

                        return (
                          <div
                            key={room.id}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={room.label}
                              onChange={(e) =>
                                updateRoom(listing.id, room.id, {
                                  label: e.target.value,
                                })
                              }
                              className="input-base text-[11px] py-0.5 w-20 shrink-0"
                              placeholder="Label"
                            />
                            <div className="relative flex items-center">
                              <span className="absolute left-1.5 text-[10px] text-slate-400 pointer-events-none">
                                $
                              </span>
                              <input
                                type="number"
                                value={room.price || ""}
                                onChange={(e) =>
                                  updateRoom(listing.id, room.id, {
                                    price: Number(e.target.value) || 0,
                                  })
                                }
                                className="input-base text-[11px] py-0.5 pl-4 w-20 shrink-0"
                                placeholder="0"
                              />
                            </div>
                            <select
                              value={room.claimedBy ?? ""}
                              onChange={(e) =>
                                updateRoom(listing.id, room.id, {
                                  claimedBy: e.target.value || undefined,
                                })
                              }
                              className="input-base text-[11px] py-0.5 flex-1 min-w-0"
                            >
                              <option value="">Unclaimed</option>
                              {availableRoommates.map((rm) => (
                                <option key={rm.id} value={rm.id}>
                                  {rm.name}
                                </option>
                              ))}
                              {room.claimedBy &&
                                !availableRoommates.find(
                                  (rm) => rm.id === room.claimedBy,
                                ) && (
                                  <option value={room.claimedBy}>
                                    {roommates.find(
                                      (rm) => rm.id === room.claimedBy,
                                    )?.name ?? "Unknown"}
                                  </option>
                                )}
                            </select>
                            <button
                              onClick={() => removeRoom(listing.id, room.id)}
                              className="text-slate-300 hover:text-red-400 transition-colors shrink-0"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        );
                      })}

                      <button
                        onClick={() => addRoom(listing.id)}
                        className="flex items-center gap-1 text-[11px] text-blue-600 hover:underline"
                      >
                        <Plus size={10} /> Add Room
                      </button>

                      {data.rooms.length > 0 && (
                        <div
                          className={`text-[10px] font-medium ${diff === 0 ? "text-green-600" : "text-yellow-600"}`}
                        >
                          Allocated: {fmt(allocated)} / {fmt(listing.price)}{" "}
                          {diff === 0
                            ? "✓ Balanced"
                            : diff > 0
                              ? `Diff: +${fmt(diff)}`
                              : `Diff: −${fmt(Math.abs(diff))}`}
                        </div>
                      )}

                      {roommates.length > 0 && (
                        <div className="border-t border-slate-100 pt-2 space-y-1.5">
                          <p className="text-[10px] text-slate-400 font-medium">
                            Notes:
                          </p>
                          {roommates.map((rm) => (
                            <div
                              key={rm.id}
                              className="flex items-start gap-1.5"
                            >
                              <div
                                className="w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-white mt-0.5"
                                style={{ backgroundColor: rm.color }}
                              >
                                {rm.name.charAt(0).toUpperCase()}
                              </div>
                              <textarea
                                value={data.roommateNotes[rm.id] ?? ""}
                                onChange={(e) =>
                                  updateNote(listing.id, rm.id, e.target.value)
                                }
                                placeholder={`${rm.name}'s notes...`}
                                rows={1}
                                className="input-base text-[11px] flex-1 resize-none py-0.5 min-h-[28px]"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Section 3: Per-Person Cost Breakdown ── */}
      {roommates.length > 0 && listings.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Per-Person Breakdown{" "}
            <span className="normal-case font-normal text-slate-400">
              ({budgetMonths}mo)
            </span>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-[10px] border-collapse">
              <thead>
                <tr>
                  <th className="text-left py-1 pr-2 text-slate-400 font-medium">
                    Roommate
                  </th>
                  {listings.map((l) => (
                    <th
                      key={l.id}
                      className="text-right py-1 px-1 text-slate-400 font-medium max-w-[70px] truncate"
                    >
                      {l.name.split(" ")[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roommates.map((rm) => (
                  <tr key={rm.id} className="border-t border-slate-100">
                    <td className="py-1 pr-2">
                      <div className="flex items-center gap-1">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: rm.color }}
                        />
                        <span className="text-slate-700 font-medium">
                          {rm.name}
                        </span>
                      </div>
                    </td>
                    {listings.map((l) => {
                      const cost = getRoommateCost(rm.id, l.id);
                      return (
                        <td
                          key={l.id}
                          className="text-right py-1 px-1 font-mono text-slate-600"
                        >
                          {cost !== null ? fmt(cost) : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="border-t-2 border-slate-200">
                  <td className="py-1 pr-2 text-slate-500 font-medium">
                    Total
                  </td>
                  {listings.map((l) => {
                    const total = roommates.reduce((sum, rm) => {
                      const cost = getRoommateCost(rm.id, l.id);
                      return sum + (cost ?? 0);
                    }, 0);
                    return (
                      <td
                        key={l.id}
                        className="text-right py-1 px-1 font-mono font-semibold text-slate-700"
                      >
                        {total > 0 ? fmt(total) : "—"}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
