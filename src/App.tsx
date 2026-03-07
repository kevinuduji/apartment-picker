import { useState, useEffect, useCallback } from "react";
import type { Comparison, User } from "./types";
import {
  loadComparisons,
  saveComparisons,
  loadUser,
  saveUser,
  clearUser,
  generateId,
} from "./lib/storage";
import { getPreloadedComparison } from "./lib/mockData";
import { computeScores } from "./lib/scoring";
import { DEFAULT_WEIGHTS, INITIAL_ACTIVE_WEIGHTS } from "./types";
import LoginPage from "./components/LoginPage";
import Dashboard from "./components/Dashboard";
import ComparisonView from "./components/ComparisonView";

type View = "login" | "dashboard" | "comparison";

export default function App() {
  const [view, setView] = useState<View>("login");
  const [user, setUser] = useState<User | null>(null);
  const [comparisons, setComparisons] = useState<Comparison[]>([]);
  const [currentComparisonId, setCurrentComparisonId] = useState<string | null>(
    null,
  );

  // ── Bootstrap ─────────────────────────────────────────────
  useEffect(() => {
    const savedUser = loadUser();
    if (savedUser) {
      setUser(savedUser);
      initComparisons();
      setView("dashboard");
    }
  }, []);

  function initComparisons() {
    let saved = loadComparisons();
    if (saved.length === 0) {
      const seed = getPreloadedComparison();
      saved = [seed];
      saveComparisons(saved);
    }
    setComparisons(saved);
  }

  // ── Persist whenever comparisons change ───────────────────
  useEffect(() => {
    if (comparisons.length > 0) saveComparisons(comparisons);
  }, [comparisons]);

  // ── Auth ──────────────────────────────────────────────────
  function handleLogin(u: User) {
    setUser(u);
    saveUser(u);
    initComparisons();
    setView("dashboard");
  }

  function handleLogout() {
    clearUser();
    setUser(null);
    setComparisons([]);
    setCurrentComparisonId(null);
    setView("login");
  }

  // ── Comparison CRUD ───────────────────────────────────────
  function handleNewComparison(name?: string) {
    const now = new Date().toISOString();
    const newComp: Comparison = {
      id: generateId(),
      name: name || `Comparison ${comparisons.length + 1}`,
      listings: [],
      weights: { ...DEFAULT_WEIGHTS },
      activeWeights: [...INITIAL_ACTIVE_WEIGHTS],
      createdAt: now,
      updatedAt: now,
    };
    const updated = [newComp, ...comparisons];
    setComparisons(updated);
    setCurrentComparisonId(newComp.id);
    setView("comparison");
  }

  function handleOpenComparison(id: string) {
    setCurrentComparisonId(id);
    setView("comparison");
  }

  const handleUpdateComparison = useCallback(
    (id: string, updater: (prev: Comparison) => Comparison) => {
      setComparisons((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...updater(c), updatedAt: new Date().toISOString() }
            : c,
        ),
      );
    },
    [],
  );

  function handleRenameComparison(id: string, name: string) {
    setComparisons((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, name, updatedAt: new Date().toISOString() } : c,
      ),
    );
  }

  function handleDeleteComparison(id: string) {
    setComparisons((prev) => {
      const next = prev.filter((c) => c.id !== id);
      // Persist immediately so empty array doesn't re-seed
      saveComparisons(next);
      return next;
    });
    if (currentComparisonId === id) {
      setCurrentComparisonId(null);
      setView("dashboard");
    }
  }

  function handleBackToDashboard() {
    setCurrentComparisonId(null);
    setView("dashboard");
  }

  // ── Render ────────────────────────────────────────────────
  if (view === "login") {
    return <LoginPage onLogin={handleLogin} />;
  }

  if (view === "dashboard" && user) {
    return (
      <Dashboard
        comparisons={comparisons}
        user={user}
        onOpenComparison={handleOpenComparison}
        onNewComparison={handleNewComparison}
        onRenameComparison={handleRenameComparison}
        onDeleteComparison={handleDeleteComparison}
        onLogout={handleLogout}
      />
    );
  }

  if (view === "comparison" && currentComparisonId) {
    const comparison = comparisons.find((c) => c.id === currentComparisonId);
    if (!comparison) {
      // Comparison was deleted; go back
      setView("dashboard");
      return null;
    }
    return (
      <ComparisonView
        comparison={comparison}
        onUpdate={handleUpdateComparison}
        onBack={handleBackToDashboard}
      />
    );
  }

  // Fallback — shouldn't normally reach here
  return <LoginPage onLogin={handleLogin} />;
}
