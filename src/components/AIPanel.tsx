import React, { useState } from 'react';
import { Listing, AIRecommendation, Weights } from '../types';
import { generateAIRecommendation } from '../lib/claude';
import { isRealMode } from '../lib/claude';
import { Sparkles, RefreshCw, Trophy, ThumbsUp, ThumbsDown } from 'lucide-react';

interface AIPanelProps {
  listings: Listing[];
  weights: Weights;
  recommendation: AIRecommendation | undefined;
  onRecommendationUpdate: (rec: AIRecommendation) => void;
}

const RANK_MEDALS = ['🥇', '🥈', '🥉'];

function MarkdownText({ text }: { text: string }) {
  // Very minimal markdown: **bold** and newlines
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong>;
        }
        return (
          <span key={i}>
            {part.split('\n\n').map((para, j) => (
              <span key={j}>
                {j > 0 && <><br /><br /></>}
                {para}
              </span>
            ))}
          </span>
        );
      })}
    </>
  );
}

export default function AIPanel({ listings, weights, recommendation, onRecommendationUpdate }: AIPanelProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const listingMap = Object.fromEntries(listings.map(l => [l.id, l]));

  async function handleGenerate() {
    if (listings.length < 2) return;
    setIsGenerating(true);
    try {
      const rec = await generateAIRecommendation(listings, weights);
      onRecommendationUpdate(rec);
    } catch (err) {
      console.error('Failed to generate recommendation:', err);
    } finally {
      setIsGenerating(false);
    }
  }

  if (listings.length === 0) {
    return (
      <div className="p-4 text-center">
        <div className="text-3xl mb-2">🏠</div>
        <p className="text-sm text-gray-500">Add listings to get AI-powered recommendations</p>
      </div>
    );
  }

  if (listings.length === 1) {
    return (
      <div className="p-4 text-center">
        <div className="text-3xl mb-2">📊</div>
        <p className="text-sm text-gray-500">Add at least 2 listings to compare</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <Sparkles size={14} className="text-blue-500" />
          <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
            AI Recommendation
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
            isRealMode()
              ? 'bg-green-100 text-green-700'
              : 'bg-gray-100 text-gray-500'
          }`}>
            {isRealMode() ? '✦ Live' : 'Demo'}
          </span>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="flex items-center gap-1 text-xs bg-blue-600 text-white px-2.5 py-1 rounded hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <RefreshCw size={11} className="animate-spin" />
            ) : (
              <Sparkles size={11} />
            )}
            {isGenerating ? 'Analyzing…' : recommendation ? 'Re-analyze' : 'Analyze'}
          </button>
        </div>
      </div>

      {isGenerating && (
        <div className="space-y-2 animate-pulse">
          <div className="skeleton h-4 rounded w-3/4" />
          <div className="skeleton h-4 rounded w-full" />
          <div className="skeleton h-4 rounded w-5/6" />
          <div className="skeleton h-4 rounded w-2/3" />
        </div>
      )}

      {!isGenerating && !recommendation && (
        <div className="text-center py-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 mb-3">
            <Sparkles size={20} className="text-blue-400" />
          </div>
          <p className="text-sm text-gray-500 mb-1">Click "Analyze" to get a ranked comparison</p>
          <p className="text-xs text-gray-400">
            {isRealMode()
              ? 'Powered by Claude AI'
              : 'Demo mode — connect API key for real insights'}
          </p>
        </div>
      )}

      {!isGenerating && recommendation && (
        <div className="space-y-4 animate-fadeIn">
          {/* Key Insight */}
          {recommendation.keyInsight && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2.5">
              <p className="text-xs text-blue-800 leading-relaxed">
                <MarkdownText text={recommendation.keyInsight} />
              </p>
            </div>
          )}

          {/* Ranked listings */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Rankings</p>
            <div className="space-y-2">
              {recommendation.rankedListings
                .slice()
                .sort((a, b) => a.rank - b.rank)
                .map(ranked => {
                  const listing = listingMap[ranked.listingId];
                  if (!listing) return null;
                  const medal = RANK_MEDALS[ranked.rank - 1] ?? `#${ranked.rank}`;
                  return (
                    <div key={ranked.listingId} className="border border-gray-100 rounded-lg p-2.5 bg-white">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-base leading-none flex-shrink-0">{medal}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-900 truncate">
                              {listing.name}
                            </p>
                            <p className="text-xs text-gray-400">${listing.price.toLocaleString()}/mo</p>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          <ScoreBadge score={ranked.score} />
                        </div>
                      </div>

                      {/* Pros & Cons */}
                      {ranked.pros.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {ranked.pros.map((pro, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-0.5 text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded"
                            >
                              <ThumbsUp size={9} />
                              {pro}
                            </span>
                          ))}
                          {ranked.cons.map((con, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-0.5 text-xs bg-red-50 text-red-600 px-1.5 py-0.5 rounded"
                            >
                              <ThumbsDown size={9} />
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
            <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Analysis</p>
            <div className="text-xs text-gray-600 leading-relaxed space-y-2 bg-gray-50 rounded-lg p-3">
              <MarkdownText text={recommendation.explanation} />
            </div>
          </div>

          {/* Footer */}
          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            <p className="text-xs text-gray-400">
              {recommendation.isReal ? '✦ Claude AI' : '◉ Demo mode'}
            </p>
            <p className="text-xs text-gray-400">
              {new Date(recommendation.generatedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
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
      ? 'bg-green-100 text-green-700'
      : score >= 50
      ? 'bg-yellow-100 text-yellow-700'
      : 'bg-red-100 text-red-700';
  return (
    <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${color}`}>
      {score}
    </span>
  );
}
