# Disclosures — Team BriefReady

- **Team Name:** Team BriefReady *(solo)*
- **Participant:** Mansuri Suman (`Sumaan0104`)
- **Repository:** https://github.com/Sumaan0104/briefready
- **Live Demo:** https://briefready-kappa-lilac.vercel.app

These disclosures satisfy **General Rules 5, 6, 7** and the **Submission Integrity** section of the event brief.

## 1. Open-Source Dependencies

Verified directly against [package.json](./package.json). No backend SDKs, databases, AI APIs, analytics packages, or pre-built UI templates are used.

| Package | Version | Type | Purpose | Licence |
| --- | --- | --- | --- | --- |
| `react` | `^19.0.0` | runtime | Client-side UI rendering | MIT |
| `react-dom` | `^19.0.0` | runtime | Browser DOM rendering | MIT |
| `@fontsource/public-sans` | `^5.2.5` | runtime | Locally bundled UI font (`Public Sans`) | OFL-1.1 |
| `@fontsource/source-serif-4` | `^5.2.5` | runtime | Locally bundled document font (`Source Serif 4`) | OFL-1.1 |
| `vite` | `^6.2.0` | dev | Local dev server & production bundler | MIT |
| `@vitejs/plugin-react` | `^4.3.4` | dev | JSX & React Fast Refresh support | MIT |
| `vitest` | `^5.1.2` | dev | Unit & invariant test runner | MIT |

**Security audit verification:** `npm audit` and `npm audit --omit=dev` both report `found 0 vulnerabilities` (upgraded from `vitest@3.2.7` in commit `696d0a8` to eliminate 3 dev-only advisories without `--force`).

## 2. External Platforms & Runtime Network Behaviour

- **GitHub** (`Sumaan0104/briefready`) — version control and commit history.
- **Vercel** (`briefready-kappa-lilac.vercel.app`) — static hosting auto-deployed from `master`.
- **After initial page load:** Zero network requests. Static scan of `src/` confirmed `0` uses of `fetch(`, external `http(s)://` URLs, `localStorage`, `sessionStorage`, `document.cookie`, or `dangerouslySetInnerHTML`.

## 3. AI Assistance Disclosure

- **Development tool used:** Google Antigravity (AI coding assistant) was used collaboratively during development to scaffold project files, implement and refine pure-JavaScript engine modules and React components, write Vitest unit tests, run end-to-end browser QA checks, draft documentation (`README.md`, `BRIEFREADY_SPEC.md`, `ROUND1_PLAN.md`, `DISCLOSURES.md`), and assist with GitHub/Vercel deployment.
- **Human ownership & direction:** Mansuri Suman (`Sumaan0104`) defined requirements, supplied real-world stress-test messages, directed rule corrections and UX fixes, reviewed every phase before advancing, and chose repository/deployment settings.
- **No AI inside the product:** BriefReady makes **zero** AI or LLM calls at runtime. Every analysis result is produced by deterministic JavaScript rules in `src/engine/`.

## 4. Originality, Reused Code & Build Window

- **Previously created project code:** None. Root commit `57c9a54` starts from an empty workspace.
- **Commit window:** All commits (`57c9a54` → latest) were created on `2026-12-27`. Confirm alignment with the event's official build window (General Rules 1 & 4).
- **Test data:** All sample requests and stress-test inputs in `tests/engine.test.js` and `ROUND1_PLAN.md` are synthetic/illustrative examples; no private client messages or scraped datasets were used.
- **No fabricated evidence:** No user surveys, interviews, or usage statistics have been invented anywhere in this repository.
