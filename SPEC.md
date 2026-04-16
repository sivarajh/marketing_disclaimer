# Payments Pitch Deck Disclaimer Automation — Product Spec

**Owner:** Payments Sales (Global Commercial Banking)
**Status:** v1.0 — Built
**Last updated:** 2026-04-16

---

## 1. Problem Statement

Payments sales professionals at global commercial banks spend significant time manually selecting and attaching jurisdiction-specific regulatory disclaimers to client pitch decks. A single multi-country pitch can span 3+ jurisdictions and 4+ product lines, each with distinct disclaimer requirements (e.g. PSD2 for EU cross-border payments, MAS PSA for Singapore, OFAC screening for US trade finance). Today, the sales person hunts through a shared drive of disclaimer templates, manually pairs the right text to each product×country combination, copies it into the deck, and hopes they didn't miss anything.

**Impact of not solving it:**
- **Regulatory risk**: missing or wrong disclaimers expose the bank to compliance findings
- **Time cost**: 30–90 minutes per pitch deck, repeated across hundreds of pitches annually
- **Inconsistency**: different sales people pick different templates for the same scenario
- **Legal review bottleneck**: every deck routes through Legal, even when disclaimers are routine

---

## 2. Goals

1. **Reduce disclaimer attachment time from ~60 minutes to under 5 minutes** per pitch deck (90%+ reduction)
2. **Achieve 100% product×country coverage** — every product mentioned in the deck for every country gets a disclaimer (vs. today's estimated 70–85% coverage)
3. **Route high-risk content to Legal automatically** via a "requires_legal_review" sensitivity flag, reducing unnecessary legal review load for standard disclaimers by 60%+
4. **Maintain a single source of truth** for disclaimer templates (seed JSON), updateable without code changes
5. **Keep the sales person in the loop** — AI drafts, human reviews and edits before anything is attached

---

## 3. Non-Goals

| Non-goal | Why out of scope |
|---|---|
| Real-time collaboration / multi-user sessions | v1 is single-user; bank-scale collaboration is a v2 concern |
| SSO / bank identity integration | v1 runs locally or on a trusted internal host; SSO is infrastructure work |
| Automatic legal sign-off workflow | Legal review routing is out of scope — we only *flag* items that need review, Legal uses existing workflows |
| Editing the original deck slides (only *appending* disclaimer slides) | Changing source content would require Legal approval of every edit path |
| Support for formats other than `.pptx` | Google Slides, Keynote, PDF are not in scope for v1 |
| Language support beyond English | v1 covers English-language disclaimers only |
| Full disclaimer authoring from scratch without templates | v1 grounds Claude on seed templates; pure zero-shot authoring is explicitly avoided for compliance reasons |
| Disclaimer version history / audit trail | v2 concern; for v1 the sales person and Legal retain their own records |

---

## 4. User Stories

### Primary persona: Sales person (Payments, Commercial Banking)
- **As a** payments sales person, **I want to** upload my pitch deck and have the right disclaimers identified automatically, **so that** I don't miss regulatory requirements for any country the client operates in.
- **As a** sales person, **I want to** see each drafted disclaimer before it's attached, **so that** I can verify the AI got the jurisdiction and product right.
- **As a** sales person, **I want to** edit the disclaimer text inline, **so that** I can adjust wording for my specific client without starting from a blank page.
- **As a** sales person, **I want to** skip disclaimers that don't apply (e.g. if a country was mentioned but isn't actually in-scope for this pitch), **so that** my output deck stays tight.
- **As a** sales person, **I want to** download the final PPTX with disclaimers appended as new slides, **so that** I don't have to manually copy content back into my deck.

### Secondary persona: Legal / Compliance reviewer
- **As a** compliance reviewer, **I want** high-risk disclaimers (e.g. Brazil FX, APAC cross-border) to be visually flagged on the output slides, **so that** I can quickly spot which items need my sign-off.
- **As a** compliance reviewer, **I want** the AI's regulatory references listed on each disclaimer slide, **so that** I can verify the basis for the drafted language.

### Tertiary persona: Team lead / sales ops
- **As a** sales ops manager, **I want to** update the seed disclaimer templates when regulations change, **so that** every sales person uses the latest approved language without a code release.

### Edge cases
- **As a** sales person with a deck mentioning no regulated products, **I want to** see a "no disclaimers required" empty state, **so that** I know the app ran but nothing needs attaching.
- **As a** sales person, **if the AI analysis fails**, **I want** a clear error message, **so that** I know to retry or report the problem.

---

## 5. Requirements

### Must-Have (P0) — shipped in v1

| # | Requirement | Acceptance criteria |
|---|---|---|
| P0-1 | User can upload a `.pptx` file via drag-drop or file picker | Given a valid `.pptx` under 50 MB, when dropped on the upload zone, then upload begins within 1s. Non-PPTX files are rejected with a clear error. |
| P0-2 | Backend extracts all visible text from the deck (titles, bodies, tables, notes) | Given a 20-slide deck with product/country mentions, when extraction runs, then >95% of textual content is present in the extracted corpus. |
| P0-3 | Claude identifies product×country pairs from deck text | Given the extracted text, the API returns a JSON array of pairs using the four supported products and canonical country/region names. Only explicit or strongly-implied pairs are returned. |
| P0-4 | Claude drafts a disclaimer for each pair with product-specific and jurisdiction-specific content | Each drafted disclaimer is ≤350 characters, references 1–3 specific regulations, and is classified into one of three sensitivity tiers. |
| P0-5 | UI shows each drafted disclaimer as a reviewable card | Each card shows: product tag, country tag, sensitivity badge, editable text, regulatory refs, and Accept/Edit/Skip actions. |
| P0-6 | Sensitivity tier controls UI treatment | `standard` = green border, `elevated` = amber badge, `requires_legal_review` = red border + warning banner + confirmation modal required before accepting. |
| P0-7 | User can accept, edit, or skip each disclaimer independently | Editing text marks status as `edited`; accepting adds green border; skipping collapses the card with a Restore link. |
| P0-8 | User cannot accept a `requires_legal_review` item without explicit confirmation | Clicking Accept opens a modal requiring "I Confirm" click; modal cannot be dismissed by backdrop click. |
| P0-9 | Export produces a new PPTX with approved disclaimers appended as new slides | Original slides are preserved byte-for-byte; disclaimer slides appear after the last original slide with a cover slide, per-disclaimer layout, and PENDING LEGAL REVIEW watermark on flagged items. |
| P0-10 | Seed disclaimer templates file grounds Claude's output | `server/data/disclaimer_templates.json` is loaded into Claude's system prompt on every disclaimer-drafting call. |
| P0-11 | Export requires at least one accepted disclaimer | Export button is disabled with a hint message until `acceptedCount ≥ 1`. |

### Nice-to-Have (P1) — fast follow

- **P1-1** Prompt caching on the disclaimer-drafting Claude call to reduce cost/latency (the seed templates are a stable ~3K token block — ideal cache target)
- **P1-2** Error recovery UX: if Claude returns malformed JSON, show a "Retry analysis" button rather than a generic error toast
- **P1-3** Persisted sessions: uploads/analyses survive a browser refresh (currently lost on reload)
- **P1-4** Bulk actions: "Accept all standard" / "Skip all" buttons for decks with many disclaimers
- **P1-5** Preview of disclaimer slides before download (inline thumbnail or first-slide preview)
- **P1-6** Configurable bank entity name — today templates contain `[Entity]` placeholder, v1 leaves that literal in output

### Future Considerations (P2) — design for, don't build yet

- **P2-1** Multi-user / team edition with SSO integration
- **P2-2** Audit trail of drafted vs. accepted vs. edited disclaimers per user
- **P2-3** Integration with Legal/Compliance ticketing (auto-raise review tickets for flagged items)
- **P2-4** Multi-language support (deck may be in English but disclaimer language may differ by jurisdiction)
- **P2-5** Support for `.pdf` and Google Slides input formats
- **P2-6** Direct editing of original deck slides (e.g. injecting footer disclaimers instead of appending new slides)
- **P2-7** Feedback loop: "Was this disclaimer correct?" user feedback routed back to template maintainers
- **P2-8** Usage analytics dashboard — which products/countries most often pitched, which disclaimers most edited

---

## 6. Success Metrics

### Leading indicators (evaluated at 2 and 4 weeks post-launch)

| Metric | Target | Stretch | Measurement |
|---|---|---|---|
| Adoption | 30% of active payments sales team use the tool at least once | 60% | App access logs |
| Median time-to-export per deck | < 5 minutes | < 3 minutes | Session start → export click timestamp |
| Accept rate (no edits) | > 60% of drafted disclaimers accepted unchanged | > 75% | UI event telemetry: accept vs. edit vs. skip |
| Error rate (Claude JSON parse failures) | < 2% of analyses | < 0.5% | Server error logs |
| Skip-all rate (all disclaimers skipped for a deck) | < 10% of sessions | < 5% | Export telemetry |

### Lagging indicators (evaluated at 1 and 3 months post-launch)

| Metric | Target | Measurement |
|---|---|---|
| Reduction in pitch deck turnaround time | 60% reduction in sales-to-client delivery cycle time | Compare Q3 vs. Q4 internal pitch cycle data |
| Legal review volume on routine disclaimers | 50% reduction in "standard" disclaimers routed through Legal | Legal team ticket categorization |
| Compliance findings on client decks | Zero disclaimer-related findings in internal audits | Quarterly compliance audit results |
| Sales NPS on deck-creation workflow | +15 points vs. baseline | Internal sales team NPS survey |

### Measurement method
- Server logs instrumented to record: upload events, analysis timing, per-disclaimer status changes, export events
- Sales operations to run a baseline survey before rollout, repeat at 1 and 3 months
- Legal team to tag incoming review requests with "routine-disclaimer" category for 90 days

---

## 7. Open Questions

| # | Question | Owner | Blocking? |
|---|---|---|---|
| OQ-1 | Who owns and updates `disclaimer_templates.json`? Legal? Sales ops? | Sales ops + Legal | Non-blocking — current file is acceptable for pilot |
| OQ-2 | What's the escalation path when a `requires_legal_review` disclaimer is accepted but Legal later rejects it? Is the PDF watermark sufficient? | Legal | Blocking for production — pilot OK |
| OQ-3 | Does the bank's Legal team approve the use of Claude (a third-party LLM) for disclaimer drafting? | Legal + Vendor Management | **BLOCKING for production rollout** |
| OQ-4 | Where should the app be hosted? Local laptop only? Internal network? Cloud? | InfoSec + Engineering | Blocking for production — current local-only OK for pilot |
| OQ-5 | Do we need to log and retain every Claude prompt + response for audit? | Compliance | Blocking for production |
| OQ-6 | Should the `[Entity]` placeholder be auto-filled based on the sales person's home entity? | Sales ops | Non-blocking — manual find/replace works for v1 |
| OQ-7 | How do we handle decks where Claude identifies a product NOT in our approved product catalogue? (e.g. crypto, DeFi) | Product + Compliance | Non-blocking — v1 constrains products to four approved categories |
| OQ-8 | What's the approval process for expanding the seed templates to cover new countries (e.g. Indonesia, Vietnam)? | Sales ops + Legal | Non-blocking |

---

## 8. Timeline Considerations

### Completed (v1 pilot build)
- Monorepo scaffold, Express backend, React frontend
- Claude integration (two API calls: extraction + drafting)
- PPTX reading via `officeparser`, PPTX writing via `pptxgenjs` + `pizzip`
- Seed templates for 13 product×country combinations
- Human-review UI with sensitivity tiering and legal review gate

### Phase 2 — internal pilot (4 weeks)
- Deploy to a small pilot group (5–10 sales people in one region)
- Collect metrics against targets in Section 6
- Resolve non-blocking open questions (OQ-1, OQ-6, OQ-7, OQ-8)

### Phase 3 — production rollout (blocked on OQ-3, OQ-4, OQ-5)
- Legal approval of Claude as a vendor for this use case
- Hosting decision + deploy to approved internal infrastructure
- Audit logging implementation
- Template ownership handed to Sales Ops + Legal
- Scale to full payments sales team

### Hard deadlines / dependencies
- **No external contractual deadlines** — this is an internal productivity tool
- **Dependency**: Legal approval of Claude as a vendor is the critical path to production
- **Dependency**: InfoSec review of hosting model before non-local deployment

---

## 9. Architecture Summary (reference)

- **Frontend:** React + Vite, plain JSX, no UI framework, CSS custom properties for design tokens
- **Backend:** Node.js + Express (ESM modules)
- **AI:** Anthropic Claude API (`claude-sonnet-4-6`), two separate calls — extraction (structured JSON output) and disclaimer drafting (batched)
- **PPTX I/O:** `officeparser` (read), `pptxgenjs` + `pizzip` (write — build new slides standalone, then merge into original PPTX via ZIP manipulation)
- **State:** Client-side React `useReducer` state machine (IDLE → UPLOADING → ANALYZING → REVIEWING → EXPORTING → DONE); server-side in-memory session map
- **Config:** `server/.env` for API keys, `server/data/disclaimer_templates.json` for grounding templates

See [QUIZZICAL-FLUTTERING-DONGARRA plan](../../.claude/plans/quizzical-fluttering-dongarra.md) for detailed technical design.
