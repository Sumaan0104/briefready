# Disclosures — Libraries, Services & AI Assistance

This document provides the disclosures required under the event's **General Rules (Rules 5, 6, 7)** and **Submission Integrity** guidelines.

## 1. Open-Source Libraries Used

No backend services, databases, AI APIs, analytics SDKs, or external templates are used.

| Package | Version | Purpose | Licence |
| --- | --- | --- | --- |
| `react` | `^19.0.0` | UI rendering (client-side only) | MIT |
| `react-dom` | `^19.0.0` | DOM rendering for React | MIT |
| `@fontsource/public-sans` | `^5.2.5` | Locally bundled UI font (`Public Sans`, no CDN requests) | OFL-1.1 |
| `@fontsource/source-serif-4` | `^5.2.5` | Locally bundled document font (`Source Serif 4`, no CDN requests) | OFL-1.1 |
| `vite` | `^6.2.0` | Dev server and production bundler (devDependency) | MIT |
| `@vitejs/plugin-react` | `^4.3.4` | React Fast Refresh & JSX transform for Vite (devDependency) | MIT |
| `vitest` | `^5.1.2` | Unit & invariant test runner (devDependency) | MIT |

## 2. External Platforms & Hosting

- **GitHub** (`https://github.com/Sumaan0104/briefready`) — source-code repository and commit history.
- **Vercel** (`https://briefready-kappa-lilac.vercel.app`) — static production hosting connected to `master`.
- **Runtime network calls:** None after initial page load. Fonts, CSS, and JavaScript are served from the built bundle (`dist/`).

## 3. AI Tool Disclosure

- **Development assistance:** An AI coding assistant (Google Antigravity) was used collaboratively during development to scaffold files, write/refactor pure JavaScript engine rules and React components, generate and expand Vitest unit tests, run end-to-end browser QA checks, draft documentation (`README.md`, `BRIEFREADY_SPEC.md`, `ROUND1_PLAN.md`, `DISCLOSURES.md`), and assist with GitHub/Vercel deployment.
- **Human direction & review:** All product specifications, rule corrections, stress-test cases, UX fixes, visibility choices, and phase approvals were directed and reviewed by the repository owner (`Sumaan0104`).
- **No AI in the product itself:** BriefReady contains **no** AI model or LLM API at runtime; all analysis is performed by deterministic pure-JavaScript rules in `src/engine/`.

## 4. Reused Code & Pre-existing Work

- **Previously created project code:** None. All application and engine code was written in this repository (initial root commit `57c9a54` on `2026-12-27`).
- **Templates / Boilerplate:** Minimal Vite + React entry files (`index.html`, `vite.config.js`, `src/main.jsx`) written directly for this project.
- **Build-window note:** All commits (`57c9a54` → latest) were created on `2026-12-27`. Confirm alignment with the event's official build window for each round.

## 5. Data & Privacy Disclosure

- No personal data, user accounts, cookies, browser storage (`localStorage` / `sessionStorage`), or analytics are collected or persisted.
- Test messages used in `tests/engine.test.js` and `ROUND1_PLAN.md` are synthetic/illustrative examples (not scraped or private client data).
