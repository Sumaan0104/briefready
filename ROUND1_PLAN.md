# BriefReady — Round 1 Plan

> **Honest status note:** This project already has a working implementation and live deployment on `2026-12-27` (commits `57c9a54` through `601869f`). Please confirm the official event build window under General Rules 1 & 4 before submitting. No interviews, surveys, or external statistics have been fabricated anywhere in this document.

- **Live URL:** https://briefready-kappa-lilac.vercel.app
- **Repository:** https://github.com/Sumaan0104/briefready *(switch to Public before Round 2 judging if required)*
- **Specification:** [BRIEFREADY_SPEC.md](./BRIEFREADY_SPEC.md)
- **Disclosures:** [DISCLOSURES.md](./DISCLOSURES.md)

---

## 1. Problem Definition & Evidence

Freelancers and small teams typically receive project requests through informal chat apps (WhatsApp, Slack, DMs) or short emails. Those messages routinely omit critical scoping decisions:

- Page count or exact page names
- Required features vs optional wishes
- Who provides copy, photos, logo, and assets
- Concrete launch dates (instead of `"ASAP"`, `"quickly"`, `"next week"`, or `"before exams"`)
- Budget or budget range (or conflicting figures across sentences)
- Hosting, domain, and **Definition of done**

For example, **`"Build a modern website quickly"`** confirms only that a `website` is requested. It does **not** specify pages, features, content ownership, what `"modern"` looks like, or what date `"quickly"` means. When builders—or AI tools—silently fill in those blanks, the client and builder start work with mismatched expectations, causing scope creep, missed deadlines, and unpaid rework.

### Supporting Evidence (Desk Observation — Structured Request Scenarios)

Rather than citing invented percentages or fake surveys, we performed structured desk analysis across realistic chat/email request patterns representing common freelance niches (bakery, dental clinic, coaching classes, hotel, NGO, photographer, shop redesign, mobile app). Key recurring failure modes observed:

| Request Pattern Observed | Example Phrase | Risk if Assumed | How BriefReady Handles It |
| --- | --- | --- | --- |
| Vague design / urgency terms | `"modern"`, `"simple"`, `"ASAP"`, `"quickly"` | Builder guesses style or timeline | Flagged **Unclear** with exact quote; never enters confirmed brief |
| Tentative / hedged scope | `"maybe a blog later"`, `"if possible, add online payment"`, `"would be nice if budget allows"` | Optional wish treated as promised deliverable | Marked **Unclear**; comma-scope preserves hedge reach |
| Negations & double negations | `"No online payment"`, `"don't need login, payments or a blog"`, `"can't launch without WhatsApp chat"`, `"no broken links"` | Missed exclusion, or required feature wrongly excluded | Exclusions placed in **Out of scope** (never checklist); `"no broken links"` classified as **Definition of done**; unexplained negation safety net |
| Conflicting instructions / values | `"5 pages. Actually make it 8."`, `"Budget is 40,000. Actually make it 50,000."`, `"Don't add login. Actually, add login"` | Builder commits to wrong number or feature | All conflicting items marked **Unclear** (`Conflicting values` / `Conflicting instructions`) and surfaced first in questions |
| Relative, event, or ambiguous dates | `"next week"`, `"before exams"`, `"before Diwali"`, `"05/06/2027"` | DD/MM vs MM/DD confusion or missed event target | Marked **Unclear**; same day/month with or without year (`15 January` / `15/01/2027`) does not falsely conflict |
| Regional budgets & shorthand | `"₹15,000"`, `"Rs. 20,000"`, `"around 10k"`, `"1 lakh"`, `"25k to 30k"` | Missing or split currency figures | Supported with range parsing; approximation words (`around`, `about`, `approx.`) mark **Unclear** |
| Mixed-language snippets | `"Online booking nahi chahiye. Jaldi banana hai."` | Wrongly confirmed or excluded feature | Mixed-language words trigger **Unclear** (`"Mixed language, please confirm"`); unmatched parts stay visible in **Unsorted** |
| Missing project essentials | No budget, hosting, or Definition of done | Late surprise costs or endless revisions | Explicitly listed as **Missing** and `To be confirmed` in the brief |

### Optional Real-World Validation Guide *(Not yet conducted — fill in if run before submission)*

> **Action for team:** Before Round 2/3, share BriefReady with 3–5 real freelancers or students who take client work and paste real anonymized notes below. Do **not** fabricate responses.

Suggested 5-question interview / test script:
1. Paste one real anonymized past client message into BriefReady. Did it catch the main unclear or missing points?
2. Which item (if any) did it label wrongly or leave in **Unsorted**?
3. Would you send the generated questions list to a client after quick edits? What would you change?
4. Did separating **Out of scope** from the **Deliverables checklist** help prevent misunderstandings?
5. What single improvement would make this part of your real intake workflow?

`[Fill in real interview/survey notes here, or state "Desk analysis only in Round 1."]`

---

## 2. Target Users, Needs & Organisational Setting

| User Group | Setting | Core Need |
| --- | --- | --- |
| **Solo freelancers** (web/app developers, designers, no-code builders) | Receive briefs directly via WhatsApp, email, or DMs before sending a quote | Quickly see what is confirmed vs risky, copy polite client questions, and lock down scope before quoting |
| **Small agencies & dev teams (2–5 people)** | One member collects the request and hands off scope to designers/developers | Produce a clean, traceable brief linked directly to exact client quotes so nothing is assumed during handoff |
| **Student builders / project teams** | Informal scope from non-technical stakeholders (NGOs, local shops, faculty) | Clear, plain-English checklist of what is in scope, out of scope, and still `To be confirmed` |

---

## 3. Proposed Solution & End-to-End Workflow

**Value proposition:** *Paste one messy client request. Get a quote-cited review, an editable confirmed-only brief, a deliverables checklist, and prioritised client questions — without ever presenting an assumption as a fact.*

```mermaid
flowchart LR
  A["Paste client request\n(or Try a sample)"] --> B["Input guards\n(Empty / >10,000 chars / Non-English)"]
  B --> C["Pure-JS rule engine\n(src/engine/*)"]
  C --> D["Side-by-side markup\n(Request + Review)"]
  D --> E["Editable Brief &\nDeliverables checklist\n(Confirmed only / TBC)"]
  D --> F["Prioritised Questions\n(Top 7 + Show all)"]
  F --> G["Add client answer\n(In scope / Out of scope + Undo)"]
  G --> D
  E --> H["Plain-text Copy brief\n(with fallback textarea)"]
  F --> I["Plain-text Copy questions\n(with fallback textarea)"]
```

### Key Differentiator (Originality of Approach)

Unlike generic AI summarisers that smoothly paraphrase and silently guess missing requirements, BriefReady is:
1. **Deterministic & auditable:** Pure JavaScript rule engine — zero AI API calls, zero hallucinated deliverables, identical output for identical input.
2. **Quote-locked by formal invariants:** Every request-sourced non-missing item satisfies `input.slice(start, end) === quote` and `quote.includes(value)`.
3. **Conservative safety nets:** Hedges override negation, commas do not cancel hedges/negations, unexplained negations (`not`, `n't`, `no`, `never`, `without`) downgrade items to `unclear`, mixed-language sentences (`nahi`, `nathi`, `chahiye`, `hai`, `joiye`, `joitu`) never auto-confirm, and unmatched clauses appear in **Unsorted** instead of being dropped.
4. **Editor-on-paper UX:** Built as a working document tool (desk `#E9ECEF`, paper `#FFFFFF`, ink `#16202A`, `Source Serif 4` + `Public Sans`, geometric shape + text status indicators), not a marketing landing page.

---

## 4. Technical Plan & Architecture

- **Frontend:** React 19 + Vite 6, JavaScript (ES modules), plain CSS with custom properties (`src/styles.css`).
- **Fonts:** `@fontsource/source-serif-4` and `@fontsource/public-sans` bundled locally (zero external CDN calls after page load).
- **Engine (`src/engine/` — zero React imports):**
  - `split.js` — offset-preserving clause splitter (`e.g.`, `rs.`, decimals, domains, comma-formatted numbers).
  - `lexicon.js` — fields, hedges, vague terms, negations, quality phrases, mixed-language words, question templates.
  - `rules.js` — whole-word matchers for goals, pages (counts + comma-separated names + `<topic> page`), features (user actions, language versions, platforms, `WhatsApp chat`, `mobile-friendly`), content, responsibilities, hosting (`Hosting on Vercel`), done criteria (`no broken links`), dates (full / ambiguous / relative / event), budgets (currency, `10k`, `1 lakh`, ranges, approx), references (`like Zomato`), and performance constraints.
  - `analyze.js` — sentence & comma-group orchestration, revision-topic inheritance (`Actually make it X`), conflict detection, mixed-language guard, unexplained-negation safety net, `isMostlyNonEnglish()`, `MAX_REQUEST_LENGTH`.
  - `questions.js` — priority-ordered fixed templates (`conflicts` → `pages` → `features` → `constraints` → `deadline` → `content` → `done` → `responsibilities` → `design` → `budget` → `hosting`), top-7 cap, semantic keys.
  - `brief.js` — deduplicated brief & checklist builders (`To be confirmed` for unresolved fields), immutable `applyUserEdit`, `applyOutOfScopeEdit` (preserving untouched source/spans), and `applyClientReply` (conflict resolution + edit preservation).
- **Testing:** Vitest 5.1.2 (`tests/engine.test.js` — **60/60 tests passing** across invariants, spec tests A–E, comma scope, negation safety net, stress cases, and audit regressions).
- **Integrations / Data sources / Storage:** None. Zero backend, zero database, zero AI API, zero analytics, zero cookies or `localStorage`/`sessionStorage`.
- **Hosting & CI:** GitHub (`Sumaan0104/briefready`) connected to Vercel (`master` auto-deploy).

### Responsible Design (Privacy, Security, Accessibility & Human Oversight)

- **Privacy:** All analysis runs locally in the user's browser. Pasted client messages never leave the device and are cleared on refresh.
- **Security:** Client text is rendered strictly as React text nodes (zero `dangerouslySetInnerHTML`, verified against XSS payloads `<img onerror>` / `<script>`). `npm audit` reports **0 vulnerabilities**.
- **Accessibility:** Explicit form labels, skip-to-content link, `ArrowLeft`/`ArrowRight`/`Home`/`End` tablist navigation, visible `#1F4FD1` `:focus-visible` rings, status shown via **text + geometric shape + colour**, WCAG AA contrast, zero horizontal overflow at `360px` (`scrollbar-gutter: stable`).
- **Human oversight:** Unresolved items never appear as confirmed deliverables. Users explicitly choose `In scope` or `Out of scope` when recording client answers, edits are tagged `Edited by you` (never silently overwritten), replies are tagged `From client reply` with **Undo**, and **New request** asks for in-page confirmation before discarding edits.

---

## 5. Development Plan, Scope & Role Allocation

### Scope Boundaries

- **In scope (MVP):** Single pasted English request, highlighted review, editable brief & checklist, Out of scope separation, prioritised client questions with Edit/Remove/Show all, manual client answers + Undo, plain-text copy with fallback, empty/>10,000-char/non-English input states, responsive `360px` layout.
- **Out of scope (intentional):** Gmail/Slack/WhatsApp integrations, user accounts/cloud sync, automated client emailing, AI/LLM paraphrasing, multi-document workspaces.

### Milestones & Progress

| Phase | Deliverable | Status | Commit |
| --- | --- | --- | --- |
| Phase 1 | Pure JS engine, invariants, spec, initial tests | Complete | `57c9a54` |
| Phase 2 | Input screen, sticky paper highlights, grouped review, `360px` tabs | Complete | `989d33b` |
| Phase 3 | Editable brief & checklist, client answers + Undo, questions, plain-text copy | Complete | `e6c0624` |
| Phase 4 | Empty/>10k/non-English states, a11y pass, README, Vitest 5.1.2 upgrade (`0` vulns) | Complete | `a269628`, `696d0a8` |
| Hardening | Mixed-language, budgets/ranges, conflicts, trailing negation, safety net & E2E QA fixes (`60/60` tests) | Complete | `1e41dc5`, `92338da`, `601869f` |

### Team & Role Allocation

> **Action for team:** Replace the bracketed placeholder(s) below with exact participant name(s), roles, and personal contributions.

| Name / Handle | Role | Contribution |
| --- | --- | --- |
| `[Fill in full name]` (`Sumaan0104`) | `[e.g. Solo Builder / Project Lead]` | Problem framing, specification & edge-case testing, engine rules & review, UI/UX verification, GitHub & Vercel deployment *(see [DISCLOSURES.md](./DISCLOSURES.md) for AI assistance)* |

---

## 6. Expected Impact

- **Fewer misaligned starts:** Ambiguous phrases (`modern`, `ASAP`, `around 10k`, `05/06/2027`) and missing decisions (`Definition of done`, hosting, budget) are caught *before* quoting or building.
- **Faster client clarification:** Freelancers send a concise, quote-backed checklist of up to 7 prioritised questions instead of back-and-forth chats.
- **Zero-trust privacy fit:** Clients' confidential requests stay strictly in-browser, safe for agencies and freelancers handling NDAs.

---

## 7. Three Named Improvements (Tracked for Rounds 2 & 3)

1. **Structured client-reply paste & suggested matching** — Allow pasting a client's follow-up reply message to propose matched answers next to open questions, still requiring explicit human confirmation (`In scope` / `Out of scope`) and supporting **Undo**.
2. **Print / PDF-ready brief & checklist export** — Add a clean `@media print` document layout and one-click Save as PDF option alongside plain-text copy so freelancers can share a polished sign-off document with clients.
3. **Expanded mixed-language (Hinglish/Gujlish) & project-type checklist templates** — Broaden non-English/code-mixed phrase detection (always keeping conservative `unclear` safety nets) and add optional missing-decision templates tailored to project types (e.g. e-commerce, coaching/booking, portfolio).
