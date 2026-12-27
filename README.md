# BriefReady

BriefReady helps freelancers turn a messy client message into a structured review, an editable brief, a deliverables checklist, and prioritised client questions — without ever presenting an assumption as a fact.

- **Live demo:** https://briefready-kappa-lilac.vercel.app
- **Round 1 Plan:** [ROUND1_PLAN.md](./ROUND1_PLAN.md)
- **Specification:** [BRIEFREADY_SPEC.md](./BRIEFREADY_SPEC.md)
- **Disclosures (libraries, hosting, AI):** [DISCLOSURES.md](./DISCLOSURES.md)

## Problem

Client requests rarely arrive complete. Freelancers often miss vague language (`modern`, `ASAP`, `fast website`), tentative scope (`maybe a blog later`, `if possible`), exclusions (`no online payment`), ambiguous dates (`05/06/2027`), or contradictions (`5 pages... actually 8 pages`), leading to scope creep and rework.

## How it works

1. Paste one client message (or click **Try a sample**).
2. BriefReady runs a pure JavaScript, deterministic rule engine in the browser — no backend, no AI API, no database, no browser storage, and no network requests after the page loads.
3. View the original request with linked highlights beside three workspace views:
   - **Review** — items grouped as Confirmed, Unclear, Missing, and Out of scope (plus Unsorted sentences when clauses do not match any rule). Clicking an item highlights and scrolls to its quote, and vice versa. Excluded items highlight their negating words too.
   - **Brief** — built strictly from confirmed items. Every other field reads `"To be confirmed"`. Exclusions appear under **Out of scope** and never enter the **Deliverables checklist**. Every field and Out of scope can be edited inline (`Edited by you`), and you can copy the latest plain-text brief.
   - **Questions** — prioritised client questions using fixed templates (top 7 shown, with a **Show all** toggle). Questions can be edited, removed, or answered inline via **Add client answer** (`In scope` or `Out of scope`, labelled `From client reply`, with **Undo**), and copied as plain text.

## Rules

- **Clause splitting:** Splits at `.`, `!`, `?` (only before a space or end of string), `;`, `,` (except numeric separators like `15,000`), newlines, and whole-word `but`. Keeps exact character offsets and does not break abbreviations like `e.g.`, decimals, or domains.
- **Whole-word matching:** Matches rules case-insensitively across `goal`, `pages`, `features`, `content`, `design`, `deadline`, `budget`, `responsibilities`, `hosting`, `done`, and `constraints`.
- **Hedges:** Words like `maybe`, `might`, `possibly`, `not sure`, `if possible`, `or something`, `probably`, `could`, and `later` mark affected items `unclear`. `"later"` inside `"no later than"` is ignored as a hedge.
- **Vague terms:** Words like `modern`, `simple`, `clean`, `nice`, `professional`, `quickly`, `soon`, `ASAP`, `user-friendly`, `cheap`, and `affordable` create an `unclear` item for that term only while leaving sibling facts untouched. `"fast website"` / `"fast loading"` creates an unclear performance constraint with its own question; other uses of `"fast"` create an unclear deadline.
- **Negation:** `no`, `don't need`, `do not need`, `don't want`, `do not want`, and `without` create confirmed `constraints` exclusions (`Out of scope`). Exceptions: `"no later than"`, `"not only"`, conversational idioms (`"no problem"`, `"no worries"`), double negations (`"can't launch without X"`), and `"no rush"` (unclear deadline). Hedges override negation.
- **Comma scope:** Commas do not cancel an active hedge or negation. List continuations inherit exclusions (`"We don't need login, payments or a blog"`), clear independent/positive clauses stop them (`"No login, we need a gallery"` / `"No login, the gallery is important"`), and uncertain scope is marked `unclear`, never `confirmed`.
- **Dates & conflicts:** Named dates (`15 January`, `Jan 15`) and unambiguous numeric dates (`15/01/2027`, `2027-01-15`) are confirmed. Ambiguous numeric dates (`05/06/2027`) and relative dates (`Friday`, `next week`, `in 2 weeks`, `month end`) are unclear. Same day and month with or without a year is not a conflict. Different values for `pages`, `deadline`, or `budget` mark all of them `unclear` (`Conflicting values`).
- **Invariants:** Every request-sourced non-missing item satisfies `input.slice(start, end) === quote` and `quote.includes(value)`. Missing items store `null` for `value`, `quote`, `start`, and `end`. Every field except `constraints` always has at least one item.
- **Privacy & safety:** Client text is rendered strictly as plain text (never `dangerouslySetInnerHTML`). Fonts (`Source Serif 4` and `Public Sans`) are bundled locally via `@fontsource`.

## Limits

- **English only:** Mostly non-English requests are blocked with a clear message.
- **10,000-character limit:** Longer messages must be shortened before analysing.
- **Rule-based parser:** Unusual phrasing may land in **Unsorted sentences** rather than being guessed.
- **No persistence:** Refreshing the page clears the current request and edits (no cookies, `localStorage`, or backend). In-page confirmation guards against accidentally discarding edits with **New request**.

## Run steps

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest unit & invariant tests
npm run build    # Production build into dist/
npm run preview  # Preview the production build locally
```
