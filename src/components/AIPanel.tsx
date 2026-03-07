import React, { useState } from "react";
import { Listing, AIRecommendation, Weights } from "../types";
import { generateAIRecommendation } from "../lib/claude";
import { isRealMode } from "../lib/claude";
import {
  Sparkles,
  RefreshCw,
  Trophy,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { computeTotal } from "./BudgetPanel";
import { Budget } from "../types";

interface AIPanelProps {
  listings: Listing[];
  weights: Weights;
  budget: Budget;
  recommendation: AIRecommendation | undefined;
  onRecommendationUpdate: (rec: AIRecommendation) => void;
  onEditListing: (id: string) => void;
}

const RANK_MEDALS = ["🥇", "🥈", "🥉"];

function MarkdownText({ text }: { text: string }) {
  // Very minimal markdown: **bold** and newlines
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold text-gray-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return (
          <span key={i}>
            {part.split("\n\n").map((para, j) => (
              <span key={j}>
                {j > 0 && (
                  <>
                    <br />
                    <br />
                  </>
                )}
                {para}
              </span>
            ))}
          </span>
        );
      })}
    </>
  );
}

export default function AIPanel({
  listings,
  weights,
  budget,
  recommendation,
  onRecommendationUpdate,
  onEditListing,
}: AIPanelProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const listingMap = Object.fromEntries(listings.map((l) => [l.id, l]));

  async function handleGenerate() {
    if (listings.length < 2) return;
    setIsGenerating(true);
    try {
      const rec = await generateAIRecommendation(listings, weights);
      onRecommendationUpdate(rec);
    } catch (err) {
      console.error("Failed to generate recommendation:", err);
    } finally {
      setIsGenerating(false);
    }
  }

  if (listings.length === 0) {
    return (
      <div className="p-8 text-center">
        <div className="text-4xl mb-4">🏠</div>
        <p className="text-base font-medium text-gray-700">No listings yet</p>
        <p className="text-sm text-gray-500 mt-1">
          Add listings to get AI-powered recommendations
        </p>
      </div>
    );
  }

  if (listings.length === 1) {
    return (
      <div className="p-8 text-center">
        <div className="text-4xl mb-4">📊</div>
        <p className="text-base font-medium text-gray-700">Need more data</p>
        <p className="text-sm text-gray-500 mt-1">
          Add at least 2 listings to compare
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-gray-400" />
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">
            AI Insights
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-tighter ${
              isRealMode()
                ? "bg-green-100 text-green-700 border border-green-200"
                : "bg-gray-100 text-gray-500 border border-gray-200"
            }`}
          >
            {isRealMode() ? "✦ Live" : "Offline"}
          </span>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="flex items-center gap-1.5 text-xs font-semibold bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          >
            {isGenerating ? (
              <RefreshCw size={12} className="animate-spin" />
            ) : (
              <Sparkles size={12} />
            )}
            {isGenerating
              ? "Analyzing…"
              : recommendation
                ? "Re-analyze"
                : "Analyze"}
          </button>
        </div>
      </div>

      {isGenerating && (
        <div className="space-y-4 animate-pulse">
          <div className="skeleton h-6 rounded-lg w-3/4" />
          <div className="skeleton h-24 rounded-lg w-full" />
          <div className="skeleton h-6 rounded-lg w-1/2" />
          <div className="space-y-2">
            <div className="skeleton h-20 rounded-lg w-full" />
            <div className="skeleton h-20 rounded-lg w-full" />
          </div>
        </div>
      )}

      {!isGenerating && !recommendation && (
        <div className="text-center py-12 border-2 border-dashed border-gray-100 rounded-2xl">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-50 mb-4 transition-transform hover:scale-110 duration-300">
            <Sparkles size={28} className="text-blue-500" />
          </div>
          <p className="text-base font-semibold text-gray-800 mb-2">
            Get Smarter Comparison
          </p>
          <p className="text-sm text-gray-500 mb-6 max-w-[200px] mx-auto">
            Click analyze to get a deep-dive comparison and rankings.
          </p>
          <button
            onClick={handleGenerate}
            className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
          >
            Start Analysis →
          </button>
        </div>
      )}

      {!isGenerating && recommendation && (
        <div className="space-y-8 animate-fadeIn">
          {/* Key Insight */}
          {recommendation.keyInsight && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl px-4 py-4 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={14} className="text-blue-600" />
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                  Top Insight
                </span>
              </div>
              <p className="text-sm text-blue-900 leading-relaxed font-medium">
                <MarkdownText text={recommendation.keyInsight} />
              </p>
            </div>
          )}

          {/* Ranked listings */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Rankings
              </p>
              <div className="h-[1px] flex-1 bg-gray-100 ml-4" />
            </div>
            <div className="space-y-3">
              {recommendation.rankedListings
                .slice()
                .sort((a, b) => a.rank - b.rank)
                .map((ranked) => {
                  const listing = listingMap[ranked.listingId];
                  if (!listing) return null;
                  const medal =
                    RANK_MEDALS[ranked.rank - 1] ?? `#${ranked.rank}`;
                  return (
                    <div
                      key={ranked.listingId}
                      onClick={() => onEditListing(listing.id)}
                      className="border border-gray-100 rounded-xl p-4 bg-white shadow-sm hover:shadow-md hover:border-blue-300 hover:bg-blue-50/30 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xl leading-none flex-shrink-0 grayscale">
                            {medal}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                              {listing.name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <p className="text-xs font-medium text-gray-500">
                                ${listing.price.toLocaleString()}/mo ($
                                {computeTotal(
                                  listing,
                                  budget,
                                ).toLocaleString()}{" "}
                                total)
                              </p>
                              <span className="text-gray-300">•</span>
                              <p className="text-xs font-medium text-gray-500">
                                {listing.neighborhood}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          <ScoreBadge score={ranked.score} />
                        </div>
                      </div>

                      {/* Pros & Cons */}
                      {(ranked.pros.length > 0 || ranked.cons.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {ranked.pros.map((pro, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 text-[10px] font-bold bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-100"
                            >
                              <ThumbsUp size={8} className="mb-0.5" />
                              {pro}
                            </span>
                          ))}
                          {ranked.cons.map((con, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 text-[10px] font-bold bg-red-50 text-red-600 px-2 py-0.5 rounded-full border border-red-100"
                            >
                              <ThumbsDown size={8} className="mb-0.5" />
                              {con}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Full explanation */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Detail Analysis
              </p>
              <div className="h-[1px] flex-1 bg-gray-100 ml-4" />
            </div>
            <div className="text-sm text-gray-600 leading-relaxed space-y-3 bg-gray-50 rounded-xl p-4 border border-gray-100">
              <MarkdownText text={recommendation.explanation} />
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-between opacity-50 hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-1.5">
              <div
                className={`w-1.5 h-1.5 rounded-full ${recommendation.isReal ? "bg-blue-500" : "bg-gray-400"}`}
              />
              <p className="text-[10px] font-bold uppercase tracking-tighter text-gray-500">
                {recommendation.isReal
                  ? "AI Powered Analysis"
                  : "Simulated Analysis"}
              </p>
            </div>
            <p className="text-[10px] font-medium text-gray-400">
              {new Date(recommendation.generatedAt).toLocaleDateString()} at{" "}
              {new Date(recommendation.generatedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 75
      ? "bg-green-100 text-green-700 border-green-200"
      : score >= 50
        ? "bg-yellow-100 text-yellow-700 border-yellow-200"
        : "bg-red-100 text-red-700 border-red-200";
  return (
    <span
      className={`text-xs font-mono font-black px-2 py-1 rounded-lg border shadow-sm ${color}`}
    >
      {score}
    </span>
  );
}
