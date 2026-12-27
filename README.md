# BriefReady

**Team BriefReady** · Built by **Mansuri Suman** (`Sumaan0104`)

BriefReady turns one pasted client request into a quote-cited review, an editable confirmed-only brief, a deliverables checklist, and prioritised client questions — **without ever presenting an assumption as a fact**.

- **Live demo:** https://briefready-kappa-lilac.vercel.app
- **Round 1 Plan & Verified Results:** [ROUND1_PLAN.md](./ROUND1_PLAN.md)
- **Technical Specification:** [BRIEFREADY_SPEC.md](./BRIEFREADY_SPEC.md)
- **Disclosures (libraries, hosting, AI):** [DISCLOSURES.md](./DISCLOSURES.md)

## Problem

Freelancers and small teams receive project requests via chat or email that frequently omit pages, features, content ownership, dates, budget, hosting, or definition of done. For example, `"Build a modern website quickly"` confirms only a `website` — silently guessing the rest leads to misaligned expectations and rework.

## How it works

1. Paste one client message (or click **Try a sample**).
2. BriefReady runs a pure JavaScript, deterministic rule engine in the browser — **no backend, no AI API, no database, no browser storage, and zero network requests after page load**.
3. Work across linked views:
   - **Request** — sticky original text with interactive highlighter marks (excluded items highlight their negating words seamlessly too).
   - **Review** — items grouped as Confirmed, Unclear (plain reasons quoting the client), Missing (compact list), and Out of scope (plus Unsorted sentences when unmatched). Clicking any item scrolls to and highlights its exact quote, and vice versa.
   - **Brief** — built strictly from confirmed items; every other field reads `"To be confirmed"`. Exclusions sit under **Out of scope** and never enter the **Deliverables checklist**. Every field is editable (`Edited by you`) and copyable as plain text.
   - **Questions** — prioritised fixed-template questions (top 7 with **Show all**). Edit, remove, or record **Add client answer** (`In scope` / `Out of scope`, labelled `From client reply`, with **Undo**), then copy as plain text (with selectable fallback if clipboard fails).

## Verified proof snapshot

- **Exact example (`"Build a modern website quickly"`):** Confirmed: `goal="website"`. Unclear: `design="modern"`, `deadline="quickly"`. Remaining 7 fields Missing (`To be confirmed` in Brief). Checklist: `1` item. Questions: `9`.
- **Sample request (bakery):** Confirmed: `5-page`, `site for my bakery`, `contact form`, `gallery`, `photos`, `I'll send photos`. Unclear: `modern`, `ASAP`, `blog`. Out of scope: `No online payment`. Missing: `budget`, `hosting`, `done`. Questions: `7` (page names asked first).
- **Automated tests:** `npm test` → **`60 passed (60)`** (`vitest v5.1.2`), verifying all 4 data-model invariants (`input.slice(start, end) === quote`, `quote.includes(value)`, null missing fields, required field coverage), comma scope, double/trailing negations, unexplained-negation safety net, mixed-language guard, Indian budgets/ranges (`₹15,000`, `Rs. 20,000`, `10k`, `1 lakh`, `25k to 30k`), event dates, conflicts, and regression fixes.
- **Security & quality:** `npm audit` → **`found 0 vulnerabilities`**. Static check of `src/` → **`0`** matches for `dangerouslySetInnerHTML`, `localStorage`, `sessionStorage`, `document.cookie`, `fetch(`, or external URLs. Verified on desktop (`1280×800`, sticky Request paper) and mobile (`360×780`, zero horizontal overflow, stable tabs).

See [ROUND1_PLAN.md](./ROUND1_PLAN.md) for the full 5-scenario proof table and [BRIEFREADY_SPEC.md](./BRIEFREADY_SPEC.md) for all 21 engine rules.

## Limits

- **English only** (mostly non-English scripts are blocked cleanly; code-mixed sentences with words like `nahi`/`chahiye`/`hai`/`nathi`/`joiye`/`joitu` mark items `unclear`).
- **10,000-character limit** per pasted request.
- **Deterministic rule-based parser:** unusual phrasing stays visible in **Unsorted sentences** rather than being guessed.
- **No persistence:** refreshing clears edits (no cookies or `localStorage`). An in-page confirmation bar guards against accidental discard via **New request**.

## Run locally

```bash
npm install
npm run dev      # Local dev server (Vite)
npm test         # Run 60 Vitest unit & invariant tests
npm run build    # Production build into dist/
npm run preview  # Preview production build
```
