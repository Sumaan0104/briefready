# BriefReady — Round 1 Plan

- **Team Name:** Team BriefReady *(solo)*
- **Participant:** Mansuri Suman (`Sumaan0104`)
- **Live Demo:** https://briefready-kappa-lilac.vercel.app
- **Repository:** https://github.com/Sumaan0104/briefready *(confirm Public visibility before Round 2 judging if required)*
- **Technical Spec:** [BRIEFREADY_SPEC.md](./BRIEFREADY_SPEC.md)
- **Disclosures:** [DISCLOSURES.md](./DISCLOSURES.md)

> **Build-window & honesty note:** All commits in this repository were created on `2026-12-27` (`57c9a54` onward). Please verify compliance with the event's official build window (General Rules 1 & 4). No external surveys, interviews, or usage statistics were fabricated; all evidence below comes from **reproducible desk analysis and live verified tool outputs**.

---

## 1. Problem Definition & Target Users

Freelancers and small teams routinely receive project requests over WhatsApp, Slack, or short emails. Those messages often leave out **pages, features, content ownership, dates, budget, hosting, or definition of done**.

When builders—or AI summarisers—silently guess those gaps, both sides start work expecting different outcomes. For example, **`"Build a modern website quickly"`** confirms only that a `website` is wanted; it leaves `"modern"`, `"quickly"`, pages, features, content, budget, responsibilities, hosting, and definition of done completely unsettled.

### Who Uses BriefReady & When

| User Group | Real-World Setting | Core Need |
| --- | --- | --- |
| **Solo freelancers** (web/app developers, designers, no-code builders) | Informal chat/email requests before quoting | Separate confirmed scope from vague wording and send short, polite client questions before starting work |
| **Small agencies & teams (2–5 people)** | Intake lead passing client message to designer/developer | Keep every requirement tied to the client's exact quote so nothing is assumed during handoff |
| **Student builders / project teams** | Requests from local shops, NGOs, clinics, or coaching classes | Turn mixed or incomplete briefs into a clear in-scope checklist vs out-of-scope list |

---

## 2. Proposed Solution & End-to-End Workflow

**Value proposition:** *Paste one messy client message. Receive a quote-cited review, an editable confirmed-only brief, a deliverables checklist, and prioritised client questions — without ever presenting an assumption as a fact.*

```mermaid
flowchart LR
  A["Paste request\n(or Try a sample)"] --> B["Input guards\n(Empty / >10k chars / Non-English)"]
  B --> C["Pure-JS rule engine\n(src/engine/*)"]
  C --> D["Side-by-side view\n(Sticky Request + Review)"]
  D --> E["Brief & Checklist\n(Confirmed only / TBC)"]
  D --> F["Prioritised Questions\n(Top 7 + Show all)"]
  F --> G["Add client answer\n(In/Out of scope + Undo)"]
  G --> D
  E --> H["Copy brief\n(Plain text + fallback)"]
  F --> I["Copy questions\n(Plain text + fallback)"]
```

### Why This Approach Is Original

1. **Deterministic, zero-hallucination engine:** Pure JavaScript rules — no AI API at runtime, no invented deliverables, identical output every time.
2. **Formal quote invariants:** Every request-sourced non-missing item is tested against `input.slice(start, end) === quote` and `quote.includes(value)`.
3. **Conservative safety nets:**
   - Hedges override negation; commas never cancel active hedges or negations.
   - Unexplained negative words (`not`, `n't`, `no`, `never`, `without`) downgrade items in that sentence to `unclear` rather than falsely confirming them.
   - Code-mixed words (`nahi`, `nathi`, `chahiye`, `hai`, `joiye`, `joitu`) mark every item in that sentence `unclear` (`"Mixed language, please confirm"`).
   - Unmatched clauses stay visible in **Unsorted sentences** rather than being silently dropped.
4. **Editor-on-paper UX:** Works like a document review tool (desk `#E9ECEF`, paper `#FFFFFF`, ink `#16202A`, `Source Serif 4` + `Public Sans`, status shown by **text + geometric shape + colour**), not a marketing page.

---

## 3. Verified Real-World Proof & Output Results

Below are **exact outputs** reproduced directly from `src/engine/` (`analyzeRequest`, `buildBrief`, `buildChecklist`, `generateQuestions`) on 5 realistic client requests. *(No interviews/surveys claimed — this is reproducible scenario proof.)*

| Scenario (Real-World Input) | Confirmed (enters Brief & Checklist) | Unclear (kept OUT of confirmed Brief) | Out of Scope | Missing (`To be confirmed`) | Unsorted | Checklist / Questions |
| --- | --- | --- | --- | --- | --- | --- |
| **1. Prompt example:** `"Build a modern website quickly"` | `goal="website"` | `design="modern"`, `deadline="quickly"` | — | `pages`, `features`, `content`, `budget`, `responsibilities`, `hosting`, `done` | — | `1` / `9` (Q1: *"Which pages do you need on the site?"*) |
| **2. Bakery sample:** `"Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later."` | `pages="5-page"`, `goal="site for my bakery"`, `features="contact form"`, `features="gallery"`, `content="photos"`, `responsibilities="I'll send photos"` | `design="modern"`, `deadline="ASAP"`, `features="blog"` (`"Maybe", "later"`) | `"No online payment"` | `budget`, `hosting`, `done` | — | `6` / `7` (Q1: *"You mentioned \"5-page\". Which pages should be included?"*) |
| **3. Coaching classes:** `"I need a website for my coaching classes. Students should see the timetable and pay fees online. Budget around 10k. Need it before exams."` | `goal="website for my coaching classes"`, `features="Students should see the timetable and pay fees online"` | `budget="around 10k"` (`"around"`), `deadline="before exams"` (relative deadline) | — | `pages`, `content`, `design`, `responsibilities`, `hosting`, `done` | — | `2` / `8` (Q1: *"Which pages do you need on the site?"*) |
| **4. Mixed-language hotel:** `"I want a website for my hotel. Online booking nahi chahiye. Jaldi banana hai."` | `goal="website for my hotel"` | `features="booking"` (`"Mixed language, please confirm"`) | — | `pages`, `content`, `design`, `deadline`, `budget`, `responsibilities`, `hosting`, `done` | `"Jaldi banana hai."` | `1` / `9` (Q1: *"Which pages do you need on the site?"*) |
| **5. Conflicting scope + range:** `"Don't add login. Actually, add login for admin only. Budget 25k to 30k."` | `budget="25k to 30k"` | `constraints="Don't add login"` (`Conflicting instructions`), `features="login"` (`Conflicting instructions`) | — | `goal`, `pages`, `content`, `design`, `deadline`, `responsibilities`, `hosting`, `done` | `"Actually"` | `1` / `9` (Q1: *"You mentioned conflicting details for out of scope (\"Don't add login\"). Which one should we follow?"*) |

**What this proves:**
- Vague adjectives (`modern`, `ASAP`, `quickly`), hedged features (`blog`), approximate budgets (`around 10k`), event deadlines (`before exams`), mixed-language clauses (`booking nahi chahiye`), and conflicting instructions (`Don't add login` vs `add login`) **never leak into the confirmed brief or checklist**.
- Exclusions (`No online payment`) appear cleanly under **Out of scope** and never enter the deliverables checklist.
- Unmatched text (`Jaldi banana hai.`, `Actually`) stays visible instead of being hidden.

*(Real-world freelancer interviews are planned for Round 2 validation, not yet conducted.)*

---

## 4. Technical Plan & Verification Evidence

### Architecture (`src/`)
- **Pure JS engine (`src/engine/`, zero React imports):** `split.js`, `lexicon.js`, `rules.js`, `analyze.js`, `questions.js`, `brief.js`. Full rule list in [BRIEFREADY_SPEC.md](./BRIEFREADY_SPEC.md).
- **UI components (`src/components/`):** `RequestInput.jsx`, `AnnotatedRequest.jsx`, `ReviewPanel.jsx`, `BriefPanel.jsx`, `QuestionsPanel.jsx`, `ClientAnswerForm.jsx`, `CopyControl.jsx`, `StatusMark.jsx`.
- **Stack:** React `^19.0.0`, Vite `^6.2.0`, Vitest `^5.1.2`, plain CSS variables, locally bundled `@fontsource/public-sans` and `@fontsource/source-serif-4`.
- **Integrations / backend / storage:** None. Zero API calls, zero databases, zero cookies/`localStorage`/`sessionStorage`, zero analytics.

### Responsible Design
- **Privacy:** Client messages are processed solely in memory in the browser and never transmitted or stored.
- **Security:** Client text renders strictly as React text nodes (no `dangerouslySetInnerHTML`); verified against `<img src=x onerror=alert(1)>` and `<script>alert(1)</script>` payloads.
- **Accessibility:** Explicit form labels, skip-to-content link, `ArrowLeft`/`ArrowRight`/`Home`/`End` tab navigation, visible `#1F4FD1` focus rings, text + geometric shape + colour status cues, AA contrast, zero overflow at `360px` (`scrollbar-gutter: stable`).
- **Human oversight:** Edits carry `Edited by you` and survive client answers; client answers require choosing `In scope` or `Out of scope`, carry `From client reply`, and include **Undo**; **New request** asks for in-page confirmation before discarding edits.

### Verified Engineering Results
- **Unit & invariant tests (`npm test`):** `60 passed (60)` in `tests/engine.test.js` (`vitest v5.1.2`, `0` invariant failures).
- **Production build (`npm run build`):** succeeds cleanly (`dist/index.html`, `dist/assets/index-k4Oy69Wd.js`, `dist/assets/index-Cq5kcRPi.css`, local `.woff`/`.woff2` fonts).
- **Security audit (`npm audit` & `npm audit --omit=dev`):** `found 0 vulnerabilities` (after dedicated upgrade to `vitest@5.1.2` in commit `696d0a8`).
- **Static safety scan of `src/`:** `0` occurrences of `dangerouslySetInnerHTML`, `localStorage`, `sessionStorage`, `document.cookie`, `fetch(`, or external `http(s)://` URLs.
- **End-to-end QA (`1280×800` desktop & `360×780` mobile):** Verified sticky left `Request` paper (`y = 16px` on scroll), seamless joined highlight border on `"No online payment"`, preserved highlights after editing Out of scope, inline `Clear` & empty discard reset, single question numbering, and identical mobile tab geometry across all 4 tabs (`bodyWidth: 344.80px`, `tablist: 320.80px`).
- **Known minor limitation observed during proof run:** On Scenario 5 above, the conflict question quotes `"Don't add login"` without yet pairing the second conflicting quote `"login"` inside the same single sentence (both items *do* appear under **Unclear** with `"Conflicting instructions"`).

---

## 5. Development Plan, Role Allocation & Expected Impact

### Milestones (Actual Git History)
| Phase | Scope | Commit |
| --- | --- | --- |
| Phase 1 | Pure JS engine, data-model invariants, spec, initial tests | `57c9a54` |
| Phase 2 | Input screen, highlighted paper view, grouped review, `360px` tabs | `989d33b` |
| Phase 3 | Editable brief/checklist, client answers + Undo, questions, copy fallback | `e6c0624` |
| Phase 4 | Empty/>10k/non-English states, a11y pass, README, `vitest@5.1.2` upgrade | `a269628`, `696d0a8` |
| Hardening | Mixed-language, Indian budgets/ranges, conflicts, trailing negation, safety net & E2E QA fixes | `1e41dc5`, `92338da`, `601869f` |

### Role Allocation
| Member | Team | Role & Verified Contributions |
| --- | --- | --- |
| **Mansuri Suman** (`Sumaan0104`) | Team BriefReady | Project Lead & Builder — defined requirements and specifications, designed stress-test cases, directed rule fixes and UX decisions, verified end-to-end behaviour across desktop and mobile, managed GitHub repository and Vercel deployment *(AI coding assistance disclosed in [DISCLOSURES.md](./DISCLOSURES.md))* |

### Scope Boundaries
- **In scope:** Single pasted English request, quote-cited highlights, Confirmed/Unclear/Missing/Out of scope review, editable confirmed-only brief & checklist, prioritised client questions with Edit/Remove/Show all, manual client replies + Undo, plain-text copy with fallback, input guards, responsive `360px` layout.
- **Out of scope:** Third-party email/chat integrations, accounts/cloud persistence, automated emails, runtime AI/LLM paraphrasing.

### Expected Impact
- Prevents scope creep before quoting by surfacing vague wording, missing `Definition of done`, conflicts, and unstated budgets upfront.
- Reduces back-and-forth messaging by turning gaps into a short, copy-ready list of up to 7 prioritised questions.
- Safe for confidential/NDA client messages because processing is 100% local in the browser.

---

## 6. Three Named Improvements (Tracked for Rounds 2 & 3)

1. **Both-sides conflict quoting + structured client-reply paste:** Show both conflicting quotes inside every conflict question (fixing the Scenario 5 gap noted above) and let users paste a client's follow-up reply to suggest answers mapped to open questions (still requiring manual `In scope` / `Out of scope` confirmation and **Undo**).
2. **Print / PDF-ready brief & checklist export:** Add a clean `@media print` layout and one-click Save as PDF view alongside plain-text copy so freelancers can share a polished sign-off document directly with clients.
3. **Expanded mixed-language (Hinglish/Gujlish) & project-type checklist templates:** Broaden code-mixed phrase handling (always preserving `unclear` safety nets) and offer optional missing-item templates tailored to common project types (e.g. e-commerce, coaching/booking, portfolio).
