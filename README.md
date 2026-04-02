# Neurova

**Cognitive fitness training for the AI age.**

[![React](https://img.shields.io/badge/React-19-087ea4?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285f4?style=flat-square&logo=googlechrome)](https://developer.chrome.com/docs/extensions/mv3/)
[![License: ISC](https://img.shields.io/badge/License-ISC-green?style=flat-square)](https://opensource.org/licenses/ISC)

---

Neurova is a Chrome extension that passively monitors your usage of AI tools (ChatGPT, Claude, Gemini, Copilot, and others) and serves you neuroscience-designed cognitive challenges calibrated to how much you've been leaning on AI. The core premise: the more you outsource thinking to machines, the more you should exercise the mental faculties they're replacing.

All data stays on your device. Zero network requests. No accounts. No telemetry.

## How It Works

1. **Background detection** -- A service worker tracks which AI tools you use, how many prompts you send, and how long your sessions last.
2. **Smart nudges** -- After configurable thresholds (every N prompts, every 90 minutes), a non-intrusive overlay appears on the AI tool's page suggesting a quick challenge.
3. **Challenge Arena** -- 12 procedurally generated challenge types across 4 cognitive domains, with adaptive difficulty that scales based on your performance.
4. **Scoring engine** -- A composite cognitive fitness score (0--100) weighted across performance (50%), consistency (30%), and AI/challenge balance (20%), with 7-day trend tracking.

## Features

- **Passive AI usage tracking** across 8 tools: ChatGPT, Claude, Gemini, Perplexity, GitHub Copilot, DeepSeek, Grok, Mistral
- **12 challenge types** spanning 4 cognitive domains:
  - *Working Memory* -- N-Back, Sequence Recall, Digit Span
  - *Critical Thinking* -- Logic Puzzles, Spot the Flaw (logical fallacies), Inference Chains
  - *Pattern Recognition* -- Matrix Reasoning, Sequence Completion, Odd One Out
  - *Problem Decomposition* -- Step Ordering, Constraint Satisfaction, Fermi Estimation
- **Adaptive difficulty** -- the system promotes you from Easy to Medium to Hard after 3 consecutive correct answers, and demotes after 2 consecutive failures
- **Streak system** -- daily challenge completion builds a streak counter
- **Analytics dashboard** -- score history charts, domain performance breakdowns, AI prompts-per-day graphs, weekly reports with strongest/weakest domain identification
- **Work Mode** -- suppresses all nudges while still tracking usage in the background
- **Custom AI tool registry** -- add any URL pattern to the tracking list
- **Data export/delete** -- full JSON export of all stored data, with one-click wipe
- **Standalone demo mode** -- runs as a regular web app (no extension install required) via Chrome API shims
- **Privacy-first** -- IndexedDB via Dexie.js, no server, no analytics, nothing leaves the browser

## Architecture

```
src/
├── background/          # Service worker — AI detection, nudge scheduling, alarms
├── content/             # Content script — injected into AI tool pages, DOM observers
├── challenges/          # 12 procedurally generated challenge types
│   ├── working-memory/      # n-back, sequence-recall, digit-span
│   ├── critical-thinking/   # logic-puzzles, spot-the-flaw, inference-chains
│   ├── pattern-recognition/ # matrix-reasoning, sequence-completion, odd-one-out
│   └── problem-decomposition/ # step-ordering, constraint-satisfaction, fermi-estimation
├── dashboard/           # React SPA — Home, Arena, Analytics, Settings
│   ├── components/
│   └── pages/
├── scoring/             # Composite score engine with weighted dimensions
├── storage/             # Dexie.js database schema and CRUD operations
└── utils/               # AI tool registry, Chrome shim for demo mode, formatters
```

The extension uses the Chrome Extension Manifest V3 architecture: a background service worker handles detection and scheduling, content scripts inject into AI tool pages to observe prompt submissions and copy events, and the dashboard is a full React SPA served from the extension popup / standalone page.

## Getting Started

### Load as Chrome Extension

```bash
git clone https://github.com/theshumba/neurova.git
cd neurova
npm install
npm run build
```

Then in Chrome:
1. Navigate to `chrome://extensions`
2. Enable "Developer mode"
3. Click "Load unpacked" and select the `dist/` folder

### Run the Standalone Demo

No extension install needed -- runs as a regular web app with mocked Chrome APIs:

```bash
npm run demo
# Opens at http://localhost:5175
```

This gives you full access to the Challenge Arena, scoring engine, and analytics dashboard without installing the extension.

### Development

```bash
npm run dev    # Vite dev server with HMR + CRXJS hot reload
npm run build  # Production build to dist/
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI Framework | React 19 |
| Language | TypeScript 5.9 |
| Build Tool | Vite 6 + [@crxjs/vite-plugin](https://crxjs.dev) |
| Styling | Tailwind CSS 4 |
| Local Database | [Dexie.js](https://dexie.org) 4 (IndexedDB wrapper) |
| Charts | [Recharts](https://recharts.org) 3 |
| Routing | React Router 7 |
| Date Utils | date-fns 4 |
| Extension API | Chrome Manifest V3 |

## Scoring Model

The cognitive fitness score is a weighted composite:

- **Performance (50%)** -- average challenge score, weighted by difficulty (Hard = 1.3x, Medium = 1.1x)
- **Consistency (30%)** -- how many of the last 7 days had challenge activity, penalised for high variance
- **Balance (20%)** -- ratio of time spent on challenges vs. time spent using AI tools

A **7-day trend** compares current-week performance against the prior week. Domain-level scores are tracked independently so you can identify cognitive strengths and weaknesses.

## License

ISC
