# கணக்கு · Kanakku

**Kanakku** (`கணக்கு`) is a voice-first, offline-capable credit notebook (`kadan` / `udhaar` ledger) built for Tamil Nadu corner-shop (`மளிகை கடை`) owners.

Designed for busy hands at a provision-store counter in Coimbatore: **there is no typing screen anywhere in the app.** Every interaction is a tap or a spoken sentence in Tamil, English, or mixed Tanglish. It runs **100% in the browser** — no backend server, no external database, and no API keys.

---

## Quick Start

### 1. Run with One Docker Command (Port 3000)

No `.env` file and no API keys are needed:

```bash
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** to view the Kanakku dashboard immediately.

### 2. Local Development & Tests

```bash
npm install
npm test          # Runs Vitest suite on the Tamil/Tanglish parser & number lexicon
npm run dev       # Starts Vite dev server
npm run build     # Type-checks and builds offline PWA bundle into dist/
```

### 3. Self-Host the Whisper Model (Optional)

By default, clicking **Download** in the header fetches and caches the open-source Whisper ONNX weights directly in browser storage from Hugging Face Hub (`onnx-community/whisper-base`). The dashboard opens and records audio offline even if the model is never downloaded.

To bundle the model files inside `public/models/` for air-gapped self-hosting:

```bash
npm run fetch-model
```

Then set `VITE_MODEL_BASE=/models` in `.env` (see `.env.example`).

### 4. Deploy to GitHub Pages

Included in `.github/workflows/pages.yml`. Pushing to `main` runs unit tests, builds with `VITE_BASE_PATH=/kanakku/`, and deploys to GitHub Pages. Routing uses `HashRouter` (`#/`, `#/inbox`, `#/kadan`, `#/reminders`, `#/settings`) so deep links never 404 on static hosts.

---

## How It Works

1. **Offline-First Capture (`src/lib/audio.ts`)**
   - Tap the giant mic button to start recording (`echoCancellation`, `noiseSuppression`, `autoGainControl`).
   - Stops automatically after **1.5 seconds of silence** (via Web Audio RMS monitoring) or a second tap.
   - Immediately stores the raw audio `Blob` and timestamp in IndexedDB (`Dexie`) with status `"pending"` and displays **`சேமிக்கப்பட்டது ✓`**, never blocking on network or model state.

2. **On-Device Whisper Transcription (`src/workers/whisper.worker.ts`)**
   - Decodes saved audio blobs to **16 kHz mono `Float32Array`** (using `AudioContext` + `OfflineAudioContext` resampling).
   - Runs `@huggingface/transformers` inside a dedicated Web Worker:
     - **WebGPU** when available (`encoder_model: fp32`, `decoder_model_merged: q4`)
     - Automatic fallback to **WASM (`q8`)** with single-thread execution when `crossOriginIsolated` (`COOP`/`COEP`) headers are absent, ensuring out-of-the-box compatibility on GitHub Pages and plain Nginx.
   - Selectable models in Settings: `whisper-tiny`, `whisper-base` (default), `whisper-small`.

3. **Deterministic Tanglish + Tamil Rule Parser (`src/lib/parser.ts`, `src/lib/tamilNormalizer.ts`, `src/lib/tamilNumbers.ts`)**
   - Transliterates Tamil Unicode (`\u0B80-\u0BFF`) into a canonical phonetic key (`toPhoneticKey`) so Tamil script (`கடன்`, `உதார்`, `பாக்கி`, `திரும்ப கொடுத்தாங்க`, `நாளைக்கு`), romanized Tanglish (`kadan`, `udhaar`, `baaki`, `thiruppi kuduthaanga`, `naalaikku`), and English words match in the same sentence without external LLMs.
   - Parses spoken Tamil number words (`nooru`=100, `irunooru`=200, `munnooru`=300, `naanooru`=400, `ainooru`=500, `aayiram`=1000, `ezhubathi`=70, `thonnooru`=90, compounds like `irunoothi aimbathu`=250) alongside digits, separating item quantities (`2 kg arisi`) from currency amounts (`180 rupees`).
   - Fuzzy-matches customer names in both scripts while preserving how the name was spoken.

4. **Voice Confirmation & Single-Field Correction (`src/components/ConfirmationModal.tsx`)**
   - Reads every proposed action aloud via `speechSynthesis` (`ta-IN` -> `en-IN` -> Web Audio chime fallback), e.g. *"Selvi akka, 180 rupees, kadan. Sariya?"*
   - Shows giant **ஆமா** (Yes) and **இல்ல** (No) buttons and optionally listens up to 3 seconds through Whisper for spoken confirmation (`aama`, `sari`, `ok`, `yes`, `illa`, `venaam`, `no`).
   - If confidence is `< 0.75`, two customers match closely, or the rupee amount is missing, asks one short clarifying question aloud instead of guessing.
   - On **இல்ல (No)**, asks *"Enna maatharanum?"* and re-captures only the wrong field.

5. **Safe Action Execution (`src/lib/ledgerActions.ts`)**
   - Updates the Dexie ledger and customer balance atomically, schedules local notifications for reminders, and drafts polite Tamil WhatsApp links (`wa.me/?text=...`) with optional `upi://pay` links when a UPI ID is saved. Never auto-sends messages and never moves money.

---

## Honest Limitations

- **Tamil & Tanglish Accuracy on Small Whisper Models:** `whisper-tiny` (~40 MB) and `whisper-base` (~75 MB) download quickly and run on modest devices, but can mis-transcribe fast colloquial Coimbatore Tamil, shop background noise, or code-switched Tanglish proper nouns. Switching to `whisper-small` (~240 MB) in Settings improves Tamil recognition at the cost of a larger initial download and slower WASM inference (~3–8s per clip on CPU vs <1.5s on WebGPU). Because of this, Kanakku always keeps the raw audio until confirmed, reads amounts back aloud, and requires explicit confirmation before writing to the ledger.
- **Browser `speechSynthesis` Voices:** Native `ta-IN` TTS voices are pre-installed on Android Chrome and many Windows/macOS setups, but some Linux/desktop browsers only ship English voices. When `ta-IN` is missing, Kanakku falls back to `en-IN` (which reads romanized Tanglish prompts clearly) and then to a non-blocking confirmation tone.
- **Microphone & Local Notifications on Origins:** Browsers require a secure context (`https://` on GitHub Pages or `http://localhost:3000` locally) for `getUserMedia` microphone access. Local reminders fire while the PWA/tab is open; background push when the browser process is killed is intentionally omitted because there is no backend push server.
