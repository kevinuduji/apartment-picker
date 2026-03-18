# NestIQ 🏠

**A smart apartment comparison tool** — add listings, tune what matters to you, and let AI pick the winner.

![NestIQ Comparison View](./docs/screenshot.png)

---

## The Problem

Apartment hunting is chaotic. You're juggling 10+ browser tabs, spreadsheets, and gut feelings — trying to weigh rent against commute time, safety, square footage, and a dozen other factors at once. Most people end up making the decision emotionally rather than analytically, and regret it later.

## The Solution

NestIQ brings all your candidates into one structured view and scores them against what *you* actually care about:

- **Add listings** by URL or manually — pull in rent, neighborhood, sqft, bed/bath, commute, safety, amenities, and more
- **Tune your weights** — slider controls let you dial up how much price, commute, safety, or aesthetics matter to you personally
- **Track destinations** — add locations (office, gym, family) and see distance-to-each for every listing
- **Budget calculator** — model total cost over your lease term including utilities, deposits, and broker fees
- **Roommate planner** — split costs across roommates and see each person's share per listing
- **AI analysis** — powered by Claude, get a narrative comparison and a ranked recommendation based on your priorities
- **Two views** — toggle between a sortable data table and a visual card grid

All data is persisted locally — no account required to get started.

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- An [Anthropic API key](https://console.anthropic.com/) *(optional — app runs in demo mode without it)*

### Install & Run

```bash
git clone https://github.com/your-username/apartment-picker.git
cd apartment-picker

# Install dependencies
npm install

# Set up environment (optional, for live AI features)
cp .env.example .env
# Edit .env and add your VITE_ANTHROPIC_API_KEY

# Start the dev server
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

> **No API key?** The app ships with sample data and simulated AI responses so you can explore all features right away.

---

## Tech Stack

| Layer | Choice |
|---|---|
| UI | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS |
| AI | Anthropic Claude (via `@anthropic-ai/sdk`) |
| Storage | `localStorage` (no backend needed) |
