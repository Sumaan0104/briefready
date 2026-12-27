# BriefReady Specification

## Product

A freelancer pastes one client request. BriefReady shows what is Confirmed, Unclear or Missing, then produces an editable brief, a deliverables checklist and prioritised client questions. It never presents an assumption as a fact.

## Stack

- React + Vite, JavaScript, plain CSS with variables
- Vitest for tests
- No backend, AI API, database, analytics or browser storage
- No network requests after the page loads
- Fonts installed locally through `@fontsource` (`@fontsource/source-serif-4` and `@fontsource/public-sans`)

## Structure

- `src/engine/` : `split.js`, `lexicon.js`, `rules.js`, `analyze.js`, `questions.js`, `brief.js`
- `src/components/` : small React components
- `tests/` : engine tests

The engine is pure JavaScript with no React imports.

## Data model

Item: `{ id, field, status, value, quote, start, end, source, reason }`

- `status`: `confirmed` | `unclear` | `missing`
- `source`: `request` | `client-reply` | `user-edit`
- `field`: `goal`, `pages`, `features`, `content`, `design`, `deadline`, `budget`, `responsibilities`, `hosting`, `done`, `constraints`

### Invariants (test all of them)

1. `source === "request"` and not `missing`: `input.slice(start, end) === quote`.
2. `value` from the request is copied from the quote, never paraphrased.
3. `missing`: `value`, `quote`, `start` and `end` are `null`.
4. Every field except `constraints` has at least one item.

## Analysis rules

1. Split into clauses at `.` `!` `?` (only before a space or the end), `;`, `,` (except commas inside numbers like `15,000`), new lines and `"but"`. Keep character positions. Do not break `"e.g."` (and common abbreviations), decimals or domains.
2. Match each clause against field rules using whole words, ignoring case. One clause can produce several items.
3. Hedges (`maybe`, `might`, `possibly`, `not sure`, `if possible`, `or something`, `probably`, `could`, `later`) make that clause's items unclear. `"later"` inside `"no later than"` is not treated as a hedge.
4. Vague words (`modern`, `simple`, `clean`, `nice`, `professional`, `quickly`, `soon`, `ASAP`, `user-friendly`, `cheap`, `affordable`) create an unclear item for that term only. Other facts in the same clause keep their own status.
   - `modern`, `simple`, `clean`, `nice`, `professional`, `user-friendly` → `design`
   - `quickly`, `soon`, `ASAP` → `deadline`
   - `cheap`, `affordable` → `budget`
   - `"fast website"` / `"fast loading"` (and similar performance phrases) → unclear `constraints` item with its own performance question.
   - All other uses of `"fast"` → unclear `deadline` item.
   - Neither use of `"fast"` may hide missing `features`.
5. Negation (`no`, `don't need`, `do not need`, `don't want`, `do not want`, `without`) creates a confirmed `constraints` item marked as excluded (`excluded: true`), with no duplicate positive feature item.
   - `"no later than"` and `"not only"` are not exclusions.
   - Conversational idioms (`"no problem"`, `"no worries"`, `"no issue"`, `"no issues"`, `"no doubt"`) are not exclusions.
   - `"no rush"` is an unclear `deadline`.
   - Hedges win over negation.
6. **Comma scope rule:** A comma must not cancel a negation or hedge. Within comma-separated clauses (before `.`, `!`, `?`, `;`, newline, or `but`):
   - Hedges carry forward across commas in the same comma-group (e.g. `"If possible, add online payment."` marks payment unclear; `"Include a gallery, maybe a blog."` keeps gallery confirmed and marks blog unclear).
   - Negation continues across comma-separated list continuations (e.g. `"We don't need login, payments or a blog."` excludes all three).
   - Clear new positive clause openers reset active negation (e.g. `"No login, we need a gallery."` excludes login and confirms gallery).
   - If unsure how far a negation or hedge reaches, mark the item `unclear`, never `confirmed`.
7. **Dates:**
   - Named dates (`15 January`, `Jan 15`) and unambiguous numeric dates (`15/01/2027`, `2027-01-15`) are `confirmed`.
   - Ambiguous numeric dates where both parts are `<= 12` and differ (e.g. `05/06/2027`) are `unclear`.
   - Relative dates (`Friday`, `next week`, `in 2 weeks`, `month end`) are `unclear`.
   - Same day and month, with or without a year (e.g. `15 January` and `15/01/2027`), is **no conflict**.
8. Different values for `pages`, `deadline` or `budget`: mark all of them `unclear` with reason `"Conflicting values"`.
9. Phrases like `"I'll send photos"` produce both a `content` item and a `responsibilities` item.
10. **Mixed-language guard:** Sentences containing `nahi`, `nathi`, `chahiye`, `hai`, `joiye`, or `joitu` mark every item in that sentence `unclear` with reason `"Mixed language, please confirm"`, never `confirmed` or excluded.
11. **User-action features:** Clauses matching role + modal verb (`students/users/customers/admin/members/... can|should|must|...`) produce a `features` item (unclear if hedged).
12. **Budgets without currency symbols:** Detect `10k`, `1 lakh`, `1 crore`, and plain numbers in budget context. Approximations (`around`, `about`, `approx`, `approximately`, `roughly`, `nearly`, `or so`) make them `unclear`.
13. **Revision inheritance:** Revision cues (`actually`, `sorry`, `correction`, `instead`, `make it`) inherit the previous value topic (`pages`, `deadline`, or `budget`) so two different values conflict.
14. **Event-relative deadlines:** Phrases like `"before exams"`, `"before Diwali"`, or `"by the conference"` produce an `unclear` `deadline` item.
15. **Redesign, platforms, references, WhatsApp chat:** `"Redesign ..."` is `goal` (not a design requirement). `iOS` and `Android` are `features`. Capitalized reference comparisons (`"like Zomato"`, `"similar to Airbnb"`) are `unclear` `design` items. `"WhatsApp chat"` stays one `features` item.
16. **Nothing silently dropped:** Every clause without an item goes to `"unsorted"` (only a standalone pure introductory hedge like `"If possible,"` modifying a following clause is omitted from `unsorted`).
17. **Before- and after-term negations:** Recognise `"don't add/include/use"` (and `"do not ..."`) before a term, and `"is not required/needed"`, `"are not required/needed"`, `"isn't/aren't required/needed"`, `"not necessary"` after a term.
18. **Negation safety net:** If a sentence contains `not`, `n't`, `no`, `never`, or `without` that no rule explains, its items are marked `unclear`, never `confirmed`.
19. **Conflicting feature instructions:** A feature that is both excluded and requested marks both items `unclear` with reason `"Conflicting instructions"`, keeping both quotes visible.
20. **Budget ranges & optional features:** Ranges like `"25k to 30k"` or `"1 lakh to 2 lakhs"` are captured as one budget item. Phrases like `"would be nice"`, `"if budget allows"`, `"optional"` mark the feature `unclear` (language versions like `"Hindi version"` are kept as `features`).
21. **Named pages & compound goals:** Phrases like `"donation page"` match `pages`. Adjacent goal terms merge (e.g. `"Portfolio site for a photographer"`).

## Questions

Use fixed templates, quoting the client for unclear items.

Order: `conflicts`, `pages`, `features`, `constraints` (for unclear performance constraints / unclear exclusions), `deadline`, `content`, `done`, `responsibilities`, `design`, `budget`, `hosting`.

Show the top 7 with a `"Show all"` control. If a page count is given without page names, ask which pages they are.

## Brief and checklist

- Built only from confirmed items. Every other field reads `"To be confirmed"`.
- Exclusions appear under `"Out of scope"`.
- Each field is editable. An edit is labelled `"Edited by you"` and is never silently overwritten.
- `"Add client answer"` sets confirmed with source `client-reply` and is labelled `"From client reply"`.
- `"Copy brief"` and `"Copy questions"` produce clean plain text. Show success, or a clear message with selectable text if copying fails.

## States

- Empty input: explain what to paste and offer a sample request (Test A).
- Over 10,000 characters: ask the user to shorten it.
- Mostly non-English text: say that only English is supported.
- Re-analysing after edits: ask for confirmation inside the page.
- Render client text as text only. Never use `dangerouslySetInnerHTML`.

## Design

Idea: an editor marking up a client's message. It should feel like a working document tool, not a marketing landing page.

- Layout: the request on the left as a sheet of paper with highlighter marks; the review and brief on the right. On mobile, two tabs: Request and Brief.
- Clicking an item highlights its quote and scrolls to it, and the reverse.
- Colours: desk `#E9ECEF`, paper `#FFFFFF`, ink `#16202A`, action blue `#1F4FD1`, confirmed `#1B7F4B`, unclear `#B26A00`, missing `#B3261E`.
- Status is shown by text and shape as well as colour.
- Fonts: Source Serif 4 for request and brief, Public Sans for controls.
- Use dividers and spacing instead of stacks of rounded cards.
- No gradients, glow, glass effects, emoji, hero section, fake statistics, testimonials, all-caps labels or `"AI-powered"` wording.
- The only motion is the highlight responding to a click. Analysis runs immediately with no artificial loading delay.
- Visible keyboard focus, good contrast, works at 360px width.

## Tests

- A. `"Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later."`
  - confirmed: goal, 5-page, contact form, gallery, photos from client
  - unclear: modern, ASAP, blog
  - out of scope: online payment
  - missing: budget, hosting, done
- B. `"Build a modern website quickly"`
  - confirmed: website. unclear: modern, quickly. All other fields missing.
- C. `"We need 5 pages. Actually make it 8 pages. Launch by 15 January."`
  - both page counts unclear (conflict); 15 January confirmed
- D. `"We don't need login. Not sure about payments. Budget is ₹15,000."`
  - login out of scope; payments unclear; budget confirmed
- E. `"Make it like the last one."`
  - the sentence is unsorted; nothing is confirmed
- Additional Phase 1 fix cases:
  - `"We don't need login, payments or a blog."` → all three excluded
  - `"If possible, add online payment."` → payment unclear
  - `"Include a gallery, maybe a blog."` → gallery confirmed, blog unclear
  - `"No login, we need a gallery."` → login excluded, gallery confirmed
  - `"No problem, we need a blog."` → blog confirmed, no exclusion
  - `"I want a fast website."` → constraint unclear, features missing
  - `"I need it fast."` → deadline unclear
  - `"Launch on 05/06/2027."` → date unclear
  - `"Launch on 15 January. Final date is 15/01/2027."` → no conflict

## Phases

1. Engine and tests. All tests and invariants pass.
2. Input screen and linked review screen.
3. Editing, brief, checklist, questions, client answers and copy.
4. States, mobile, accessibility, final checks and deployment.

After each phase report: files changed, `npm test` output, `npm run build` output, anything not finished, and any assumption made. Never weaken or delete a test to make it pass.
