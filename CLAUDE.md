# CLAUDE.md — Disclaimer App

Payments pitch deck disclaimer automation tool. Uploads a `.pptx`, uses Claude to identify product×country pairs from the deck text, drafts jurisdiction-specific disclaimers, lets the user review/edit/skip each one, then exports a new PPTX with approved disclaimers appended as slides.

---

## Running the app

```bash
# From disclaimer-app/
npm run dev
```

Starts both servers with `concurrently`:
- **Backend**: `http://localhost:3001` (Express)
- **Frontend**: `http://localhost:5173` (Vite + React)

Health check: `curl http://localhost:3001/api/health`

### Sample deck for testing

```bash
cd sample-deck
node --input-type=module < generate.js   # or: node generate.js (if server node_modules are symlinked)
```

Generates `sample-deck/acme-payments-pitch.pptx` — 12-slide Acme Industries deck covering US, Germany, Singapore, Brazil, UAE with all four product lines.

---

## Architecture

```
disclaimer-app/
├── server/              # Node.js + Express (ESM, port 3001)
│   ├── index.js         # Entry point — dotenv.config override, route mounts
│   ├── routes/
│   │   ├── upload.js    # POST /api/upload — multer, text extraction, session creation
│   │   ├── analyze.js   # POST /api/analyze — Claude calls
│   │   └── export.js    # POST /api/export — PPTX build + stream
│   ├── services/
│   │   ├── pptxReader.js   # officeparser text extraction
│   │   ├── claudeService.js # Two Claude API calls (extract pairs + draft disclaimers)
│   │   └── pptxWriter.js   # pptxgenjs + pizzip slide append
│   └── data/
│       └── disclaimer_templates.json  # Seed grounding data for Claude (13 templates)
└── client/              # React + Vite (port 5173)
    └── src/
        ├── App.jsx                    # useReducer state machine (IDLE→…→DONE)
        ├── hooks/useDisclaimerSession.js
        ├── api/client.js
        └── components/
            ├── UploadZone.jsx
            ├── AnalysisProgress.jsx
            ├── DisclaimerReviewBoard.jsx
            ├── DisclaimerCard.jsx
            ├── SensitivityBadge.jsx
            ├── LegalWarningModal.jsx
            └── ExportPanel.jsx
```

---

## Key architectural decisions

### Environment variables
`server/index.js` uses `dotenv.config({ path, override: true })`. The `override: true` is required — Claude Code injects an empty `ANTHROPIC_API_KEY=""` into child processes, which otherwise takes precedence over the `.env` value. Do not remove it.

### Lazy Anthropic client
`claudeService.js` instantiates the Anthropic client lazily:
```js
let _client = null;
function getClient() {
  if (!_client) _client = new Anthropic();
  return _client;
}
```
This is intentional. Eager instantiation at module load reads `ANTHROPIC_API_KEY` before `dotenv.config` has run (ES module imports execute before the entry point body). Do not refactor to top-level `const client = new Anthropic()`.

### PPTX writing strategy
Two-phase: `pptxgenjs` builds a standalone disclaimer PPTX as a `Buffer`, then `pizzip` merges the new slide XML files into the original PPTX ZIP. Three XML files are patched: `ppt/presentation.xml`, `ppt/_rels/presentation.xml.rels`, and `[Content_Types].xml`. The original slides are never modified.

### Session storage
In-memory `Map` in `server/routes/upload.js` (`sessions`). Sessions are lost on server restart. This is intentional for v1 (single-user, local/pilot use). Imported into `export.js` via named export.

### multer v2
`diskStorage` is a named export in multer v2: `import multer, { diskStorage } from 'multer'`. Do not use `multer.diskStorage(...)` — that is multer v1 syntax and will throw.

### officeparser
Uses `parseOfficeAsync` from `officeparser` v4+. The API is a named export: `import { parseOfficeAsync } from 'officeparser'`. Returns a string directly (no `.text` property needed).

---

## Claude API calls

Two calls per analysis session, both using `claude-sonnet-4-6`:

| Call | Purpose | Max tokens | Returns |
|------|---------|-----------|---------|
| `extractProductsAndCountries` | Identify product×country pairs from deck text | 1024 | `[{product, country}]` |
| `draftDisclaimers` | Draft one disclaimer per pair, grounded on seed templates | 4096 | `[{product, country, sensitivity, disclaimerText, regulatoryRefs[]}]` |

Both calls strip markdown fences from responses and retry once with a corrective prompt on JSON parse failure.

**Grounding**: `disclaimer_templates.json` is injected into the system prompt of Call 2. Update this file to change what Claude uses as reference — no code change required.

---

## Sensitivity tiers

| Tier | UI | Meaning |
|------|----|---------|
| `standard` | Green border | Routine disclosure |
| `elevated` | Amber badge | Heightened regulatory risk — recommend compliance review |
| `requires_legal_review` | Red border + warning banner | Mandatory legal sign-off; Accept button opens confirmation modal |

Default tier rules in Claude system prompt:
- APAC (general) → `requires_legal_review`
- LatAm (Brazil/Mexico) → `requires_legal_review`
- MEA (UAE/Saudi) → `elevated` or `requires_legal_review`

---

## Disclaimer status lifecycle

```
pending → accepted       (user clicked Accept, no edits)
pending → edited         (user modified textarea then accepted)
pending → skipped        (user clicked Skip; collapsible, restorable)
```

Export only includes `accepted` and `edited` disclaimers. Export button is disabled until `acceptedCount ≥ 1`.

---

## Configuration

| File | Purpose | Who updates |
|------|---------|-------------|
| `server/.env` | `ANTHROPIC_API_KEY`, `PORT` | Developer / ops |
| `server/data/disclaimer_templates.json` | Seed disclaimer templates for Claude grounding | Sales Ops + Legal (no code deploy needed) |

Copy `server/.env.example` to `server/.env` and set `ANTHROPIC_API_KEY` before starting.

---

## Products and jurisdictions in scope (v1)

**Products**: Cross-border payments, Cash management, Trade finance, Cards/acquiring

**Jurisdictions**: United States, United Kingdom, Germany, France, Singapore, Hong Kong, Australia, Japan, India, Brazil, Mexico, UAE, Saudi Arabia, South Africa — and regional labels EU, APAC, LatAm, MEA.

---

## File upload constraints

- Format: `.pptx` only (MIME type checked server-side)
- Size: 50 MB max
- Field name: `deck` (multipart/form-data)
- Stored in `server/uploads/` (gitignored)

---

## Out of scope (v1)

- Google Slides, Keynote, PDF input
- Non-English disclaimers
- SSO / bank identity
- Automatic legal sign-off workflow
- Disclaimer version history / audit trail
- Multi-user / real-time collaboration

See [SPEC.md](SPEC.md) for full requirements and open questions.
