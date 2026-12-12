<div align="center">

# Kanakku

### Voice-First, Offline Credit Notebook for Neighborhood Store Owners

[![React 19](https://img.shields.io/badge/React-19-2F6F5E?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1F2430?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![On-Device Whisper](https://img.shields.io/badge/Whisper_AI-WebGPU_%2F_WASM-2F6F5E?style=flat-square)](https://huggingface.co/docs/transformers.js)
[![100% Offline PWA](https://img.shields.io/badge/PWA-100%25_Client_Side-1F2430?style=flat-square)](https://vite-pwa-org.netlify.app/)
[![Docker Ready](https://img.shields.io/badge/Docker-Port_3000-2F6F5E?style=flat-square&logo=docker&logoColor=white)](./docker-compose.yml)

**Zero backend. Zero API keys. Zero typing screens.**  
Every credit entry, payment receipt, reminder, and WhatsApp follow-up happens through a single tap or a spoken sentence — running privately inside the browser.

[**Live Demo on GitHub Pages**](https://jackso1328.github.io/kanakku/) · [**Quick Start**](#-quick-start) · [**Architecture**](#-system-architecture) · [**Voice Flow**](#-end-to-end-voice-pipeline)

</div>

---

## Why Kanakku?

Provision-store owners manage dozens of daily credit (*kadan* / *udhaar*) transactions with busy hands at the counter. **Kanakku** replaces paper notebooks and keyboard-heavy apps with a calm, sunlight-readable, touch-and-voice ledger:

- **Zero Typing Anywhere** — Not a single text input box in the entire application. Everything is driven by natural speech or large `56px+` touch targets.
- **Instant Offline Capture** — Audio recordings are saved immediately to IndexedDB (`Saved ✓`) before transcription even begins, ensuring zero lost entries.
- **On-Device Whisper Speech-to-Text** — Runs OpenAI Whisper (`tiny`, `base`, `small`) in a dedicated Web Worker using **WebGPU** (`fp32`/`q4`) with automatic **WASM (`q8`)** fallback.
- **Deterministic Multilingual Rule Engine** — Understands English, Tanglish, Tamil, and Hindi spoken phrases, separates item quantities (`2 kg arisi`) from currency amounts (`180 rupees`), and fuzzy-matches customers deterministically without external LLM calls.
- **Independent Display & Agent Voice Languages** — English by default for both dashboard text and spoken agent responses, with one-tap switching across **English**, **Tamil (தமிழ்)**, and **Hindi (हिन्दी)** in Settings.

---

## System Architecture

```mermaid
flowchart LR
    subgraph UI["Client UI Layer (React 19 + HashRouter)"]
        T["Today Dashboard\n(SVG Charts & KPIs)"]
        I["Voice Inbox\n(Offline Audio Queue)"]
        K["Customers Ledger\n(Balances & Filters)"]
        R["Reminders\n(Notifications & WhatsApp)"]
        S["Settings\n(UI & Agent Languages)"]
    end

    subgraph Engine["On-Device Voice & Rule Engine"]
        MIC["Web Audio Capture\n(1.5s Silence Auto-Stop)"]
        DEC["16 kHz Mono\nFloat32 Resampler"]
        WW["Whisper Web Worker\n(WebGPU fp32/q4 · WASM q8)"]
        PAR["Deterministic Parser\n(Phonetic & Number Lexicon)"]
        TTS["Voice Confirmation\n(SpeechSynthesis + 3s Listen)"]
    end

    subgraph Storage["Browser Storage (No Backend)"]
        DB[("Dexie IndexedDB\nCustomers · Ledger · Audio")]
        SW[("PWA Service Worker\nFonts · App Shell · WASM")]
    end

    MIC -->|"Immediate Blob Save"| DB
    DB -->|"Pending Queue"| DEC
    DEC --> WW
    WW -->|"Transcript"| PAR
    PAR -->|"Proposed Action"| TTS
    TTS -->|"Confirmed"| DB
    DB --> UI
    SW -.->|"Offline Cache"| UI
```

---

## End-to-End Voice Pipeline

Every spoken entry passes through five deterministic stages — nothing is written to a customer's balance until explicitly confirmed by voice or tap:

```mermaid
flowchart TD
    A["1. CAPTURE\nTap giant mic button · Auto-stops on 1.5s silence"] --> B["Save raw Audio Blob to IndexedDB\nShow 'Saved ✓' immediately"]
    B --> C["2. TRANSCRIBE\nDecode to 16 kHz mono Float32\nRun Whisper in Web Worker"]
    C --> D["3. UNDERSTAND\nExtract Intent, Customer, Items, ₹ Amount & Due Date"]
    D --> E{"Confidence >= 0.75\n& Unambiguous?"}
    E -- "Needs Clarification" --> F["Ask 1 short question aloud\n(Select Customer or Amount)"]
    F --> G
    E -- "Ready" --> G["4. CONFIRM BY VOICE\nRead summary aloud + Listen 3s ('Yes' / 'No')\nShow giant Yes & No buttons"]
    G -- "No" --> H["Ask 'What should be changed?'\nRe-capture only the chosen field"]
    H --> G
    G -- "Yes" --> I["5. ACT\nWrite Ledger Entry · Update Balance\nSchedule Reminder · Draft WhatsApp Link"]
```

### Interactive Confirmation Sequence

```mermaid
sequenceDiagram
    actor Owner as Store Owner
    participant App as Kanakku UI
    participant DB as IndexedDB (Dexie)
    participant Worker as Whisper Worker
    participant Parser as Rule Parser

    Owner->>App: Speaks "Selvi akka, 2 kg arisi, 180 rupees, kadan"
    App->>DB: Save audio Blob immediately ("pending")
    App-->>Owner: Displays "Saved ✓"
    DB->>Worker: Stream 16 kHz Float32 audio
    Worker-->>Parser: Transcript text
    Parser-->>App: { intent: ledger_credit, customer: Selvi akka, items: "2 kg arisi", amount: 180 }
    App-->>Owner: Speaks "Selvi akka, 180 rupees, credit. Correct?"
    Owner->>App: Taps "Yes" (or says "Yes / Aama")
    App->>DB: Commit ₹180 credit & update balance
    App-->>Owner: Shows updated balance & prefilled WhatsApp link
```

---

## Feature Highlights

| Screen | Key Capabilities |
| :--- | :--- |
| **Today Dashboard** | Giant pulse-ring mic card, Whisper offline readiness chip, 4 `en-IN` KPI tiles with week-over-week deltas, **30-Day Outstanding SVG Area Chart**, **Top 5 Debtors** horizontal bars, **Ageing Buckets (`0–7`, `8–30`, `30+` days)**, **Time Saved** estimator, and live activity timeline. |
| **Sample Phrases Drawer** | Try 4 realistic store phrases (*credit + items*, *credit + tomorrow reminder*, *payment received*, *Friday WhatsApp reminder*) through the real parser and confirmation flow — clearly badged `typed sample, not voice`. |
| **Voice Inbox** | Replay saved offline audio recordings, monitor live worker transcription, and confirm or discard queued actions. |
| **Customers (Kadan)** | Pre-seeded with 12 realistic customer profiles and 30 days of ledger history. Filter by *All*, *Owes*, *30+ Days Overdue*, or *Settled*; open full customer ledger drawers; schedule one-tap reminders. |
| **Reminders & WhatsApp** | Local browser notifications and prefilled `wa.me` messages with optional `upi://pay` links when a store UPI ID is configured. |
| **Dual Language Settings** | Independent controls in Settings for **Display Text Language** (*English*, *Tamil*, *Hindi*) and **Agent Response & Voice Language** (*English*, *Tamil*, *Hindi*) — with **English** as the default for both. |

---

## Quick Start

### Option 1: One-Command Docker Run (Port 3000)

No `.env` file or API keys required:

```bash
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Option 2: Local Development

```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev

# Run the Vitest unit & UI test suite
npm test

# Type-check and build the offline PWA bundle
npm run build
```

### Option 3: Self-Host Whisper Weights Locally (Optional)

To bundle the ONNX Whisper model files directly into `public/models/` for air-gapped deployments:

```bash
npm run fetch-model
```

Then set `VITE_MODEL_BASE=/models` in `.env` (see [`.env.example`](./.env.example)).

---

## Deploying to GitHub Pages (Under development)

Kanakku ships with a ready-to-use GitHub Actions workflow in [`.github/workflows/pages.yml`](./.github/workflows/pages.yml):

1. Go to your repository **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push to `main` (or click **Run workflow** in the **Actions** tab) — GitHub Actions automatically runs the test suite, builds with the repository base path, and publishes your live PWA.

---

## Tech Stack & Design System

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Vite 6 + React 19 + TypeScript (`HashRouter` for static hosting) |
| **Speech Recognition** | `@huggingface/transformers` (`whisper-tiny`, `whisper-base`, `whisper-small`) |
| **Database** | `Dexie.js` on browser `IndexedDB` |
| **Offline App Shell** | `vite-plugin-pwa` (Workbox service worker + Web App Manifest) |
| **Typography** | Self-hosted `@fontsource/inter` (tabular numerals) & `@fontsource/noto-sans-tamil` |
| **Visualizations** | Hand-crafted, zero-dependency responsive SVG charts |
| **Palette** | Warm paper `#FAF8F4` · Surface `#FFFFFF` · Border `#E8E3DA` · Ink `#1F2430` · Calm Green `#2F6F5E` · Overdue Red `#B3412E` |
| **Testing** | `Vitest` + `jsdom` + `fake-indexeddb` |

---

## Project Structure

```text
kanakku/
├── .github/workflows/pages.yml   # Automated test + GitHub Pages deployment
├── scripts/fetch-model.mjs       # Optional Whisper ONNX model downloader
├── src/
│   ├── components/
│   │   ├── Charts.tsx            # Hand-written 30d Area, Top 5 & Ageing SVG charts
│   │   ├── ConfirmationModal.tsx # Voice read-back, Yes/No buttons & field editor
│   │   ├── Icons.tsx             # Crisp inline SVG icon system
│   │   └── Layout.tsx            # Responsive desktop rail / mobile bottom bar
│   ├── context/
│   │   └── VoiceEngineContext.tsx# Capture, IndexedDB queue & Worker orchestration
│   ├── db/
│   │   ├── database.ts           # Dexie schema & English-default settings
│   │   └── seed.ts               # 12 customers + 30 days of store ledger history
│   ├── lib/
│   │   ├── audio.ts              # 1.5s silence detector & 16 kHz mono decoder
│   │   ├── i18n.ts               # English, Tamil & Hindi UI localization
│   │   ├── ledgerActions.ts      # Atomic ledger updates, WhatsApp & CSV export
│   │   ├── parser.ts             # Deterministic intent, entity & fuzzy-name parser
│   │   ├── speech.ts             # Multilingual SpeechSynthesis + chime fallback
│   │   ├── tamilNormalizer.ts    # Phonetic transliteration & Levenshtein matcher
│   │   └── tamilNumbers.ts       # Spoken number word & compound parser
│   ├── pages/                    # Today, VoiceInbox, Kadan, Reminders, Settings
│   └── workers/
│       └── whisper.worker.ts     # WebGPU (fp32/q4) & WASM (q8) Whisper pipeline
├── Dockerfile                    # Multi-stage Node 22 build -> Nginx on port 3000
├── docker-compose.yml            # One-command container launch on port 3000
└── nginx.conf                    # SPA fallback & WASM/ONNX caching rules
```
