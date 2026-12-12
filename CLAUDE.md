# CLAUDE.md — UroApp

Standing instructions for Claude Code. Read at the start of every session.
Keep this file updated: when you correct me, add the rule here so it doesn't repeat.

## What this is
UroApp — a clinical intelligence app for urologists and urology residents (Gulf/MENA focus,
Arabic + English). React 18 + TypeScript + Vite + Tailwind, wrapped with Capacitor for iOS.
Owner: Dr. Ghaleb Al-Mekhlafi, urology resident, Jeddah. Built around the 18-workspace
blueprint and the prioritized roadmap in `/docs/PRD_v2.md`.

## Commands
- `npm run dev` — Vite dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`
- `npx cap sync ios` — copy web build into the iOS project
- `npx cap run ios` — run on simulator / device
- `npx cap sync android` — copy web build into the Android project (android/, added 2026-12-07).
  No JDK/Android SDK on this PC: compile with Codemagic's `android-debug-apk` workflow.
  Icons and splash come from the iOS ones via `tools/android-icons.ps1`.
- Native code lives twice: `UroNativePlugin.swift` (iOS) and `UroNativePlugin.java` (Android).
  Android has no htmlToPdf; exports use `printHtml` (system print dialog → Save as PDF).
  Paywall is forced off on Android until Google Play billing exists (`featureTiers.ts`).
- Personal records need a free account (owner 2026-12-12): wrap any new personal-record screen
  in `AccountGate` (inside ProGate, around LockGate). Reference tools never get it (Apple 5.1.1(v)).
- Screen entrances: `page-in-forward/back/tab` classes in index.css, picked in App.tsx `navigate`/
  `goBack`; the edge swipe drags the page (`lib/useEdgeSwipeBack.ts`). Transform/opacity only.
- Android Back (`lib/backButton.ts`, @capacitor/app): any new full-screen overlay, sheet or
  dialog must call `useBackHandler(close, open)` so Back closes it instead of leaving the screen.

## Architecture
- `src/App.tsx` — master state-machine router (`currentScreen`); persistent top bar + bottom nav
- `src/screens/` — one file per workspace (Dashboard, ProTools, Calculators, Guidelines, Drugs, etc.)
- `src/components/` — shared UI; `ProGate.tsx` gates Pro/Elite features
- `src/lib/` — `storage.ts` (Capacitor Preferences), `entitlements.ts` (tier context),
  `plans.ts` / `purchases.ts` (RevenueCat: product IDs, entitlements `pro`/`elite`, SDK calls)
- `components/PurchasesProvider.tsx` — the only place the tier is set; `screens/PlansScreen.tsx`
  is the paywall (prices only ever from the App Store, never hard-coded)
- `src/data/` — clinical datasets (modules, drugs, questions) bundled for offline use
- `server/` — separate deploy: AI evidence proxy (key stays server-side)
- Tiers: resident (free) / pro / elite — gated via RevenueCat entitlements, never local flags
- 3D instrument models (owner 2026-12-08, Pro feature `models3d`): `components/instruments3d/`.
  Drawn in code with three.js (pinned 0.187.0), schematic and not to scale; part names and notes
  only from the cited card in `data/instruments.ts`. The Instruments text stays free; only the
  "View in 3D" sheet is gated. Keep every three.js import behind the lazy `InstrumentViewer`
  default export, or three.js (~150 KB gzip) lands in the main bundle.

## Conventions
- TypeScript strict; no `any` in core logic. Functional components + hooks.
- Tailwind utility classes only (no separate CSS modules) except `src/styles/native.css`.
- Mobile-first; touch targets ≥ 44pt. Test at phone width before desktop.
- Use `100dvh` not `100vh`. Respect safe-area insets on top bar and bottom nav.
- Use `@capacitor/preferences` for any persisted state — never raw `localStorage`.
- Commit messages: imperative mood, ≤ 72 chars.

## Design system (match exactly — do not redesign without being asked)
- **Read `docs/DESIGN.md` before any UI work** — the design brief from the unslop + DeSlop passes
  (direction, bold move = mono readout figures, tokens, voice, structure rules).
- **Unslop pass (owner, 2026-11-22, for 1.1)** — direction: product = offline reference and shift tool
  for urology residents/urologists in the Gulf; character = exact, calm, on-shift; world = the
  hospital at night. Rules that follow from it: quiet chrome (no hue-to-hue gradients, glows,
  coloured shadows; the header bubbles are the one owner-approved exception); violet is the ONE accent (selection, primary action) — filled buttons
  use `violet-deep` so white text reaches 4.5:1; text sizes from 11/12/13/14/15/16/18/20/24/28/32;
  spacing and radii on a 4px grid; weights 400/500 (600 rare), no uppercase tracked labels, no
  trailing periods on titles/labels, no greeting headlines except Home (below); icons 1.5 stroke. Two "moments" carry
  colour: the calculator result (mono score + 3-step risk bar, `ResultRow`) and Home's On-call card.
  Signature: the mono source line (`CitationNote`) under every clinical value. The tab-bar spring
  rebound is kept on purpose (owner).
- Ground (greyer ink-navy since the unslop pass): page `#0C1220`; cards `#121A29`; steel
  `#1A2333`; lines `#232C3C`; text ink `#ECEFF4` / muted `#A3AAB8` / muted-2 `#7D8597`
- Light/dark is user-chosen (owner 2026-12-10): Dark (default) / Light / Device in More → Appearance (`lib/theme.ts`, `data-theme` on <html>). Ground and text tokens are CSS variables in index.css; use the tokens, never hard-code hexes, and check new UI in both themes.
- Accent is user-chosen (owner 2026-12-09): violet `#8B7CF6` default, ocean blue or aqua, via CSS variables in index.css + `lib/accent.ts` (More → Appearance). Keep using the `violet*` classes; they follow the choice. Never hard-code the accent hex; oncology uses the fixed `spec-onco` token.
- Signature accent: violet `#8B7CF6` (oncology). Risk colours are muted clinical tones (owner
  2026-10-31, replacing saturated red/teal as "looking AI-generated"): `crimson` token = brick
  `#C2655A` (risk/emergency only), `teal` token = sage `#7FA88A` (low), `amber` token = ochre
  `#C9A35A` (moderate). Change them in tailwind.config.js only — never hard-code hexes.
- Readout figures (`font-mono` class) use Apple's system font, SF Pro, with tabular figures
  (owner 2026-11-26, replacing Geist Mono); headings and UI stay Geist.
- Type (owner change 2026-10-31): **Geist** for headings and UI, **Geist Mono** for numerics,
  bundled via Fontsource (replaced SF Pro + Inter + JetBrains Mono). Arabic/RTL text is forced to IBM Plex Sans Arabic (`font-arabic`) via the
  `[dir="rtl"]` rule in index.css.
- Specialty colours (owner 2026-10-27, `lib/specialty.ts`, `spec-*` tokens): oncology violet,
  endourology/stones blue, functional/LUTS sky, andrology lime, paediatric pink,
  reconstruction/trauma fuchsia, general slate. For navigation/headings/category chips only —
  never on a result; teal/amber/crimson stay reserved for risk.
- Every screen opens on a coloured header (owner 2026-10-27; kept after the unslop pass at the
  owner's request, 2026-11-22: one hue per tone, no hue-to-hue blend, two soft bubbles that drift
  and lean toward a touch): `components/PageHero.tsx` —
  `PageHero` (eyebrow, title, lede, plus controls such as `HeroSearch`/`HeroTabs`/`HeroChips`)
  and `PageBody`/`PageSheet` (content on a navy sheet with rounded top corners overlapping the
  header). Tones: `violet` default, `emergency` (on-call), `pediatric`. Home uses `HeroShell`
  directly with a time-of-day greeting + first name as title (owner 2026-11-26) and the date under it, profile button and search; its cards overlap
  the band. The top
  bar is clear over the header until the page scrolls. New screens must use PageHero, not their
  own eyebrow/h2. Navy stays the app background (owner kept it).
- Glass (owner 2026-10-31, after iOS 26 Liquid Glass): `.glass` / `.glass-clear` in index.css,
  for the navigation layer only — floating pill tab bar, top bar and its buttons. Content cards
  stay solid for contrast. Solid fallback under Reduce Transparency; keep it.
- Icons: inline stroke SVGs in `src/components/icons.tsx` (1em, currentColor, 1.5 stroke).
  Do NOT use emoji as UI icons.
- Risk categories are always color-coded low=teal / moderate=amber / high=crimson

## Clinical safety rules (NON-NEGOTIABLE)
- Every clinical score, threshold, or factual claim MUST cite its primary source with a
  working link (PubMed/DOI/guideline). No numbers from memory — verify before writing.
- Never reproduce copyrighted material verbatim (AUA/EAU guideline text, AJCC TNM tables,
  ACR PI-RADS). Summarize the criteria and cite + link the source. Licensing needed before
  shipping any verbatim guideline/staging content in a paid tier.
- Never bundle guideline PDFs (AUA/EAU/etc.) in the app, `public/` or the repo — both
  societies' terms forbid redistribution in apps without a licence. Link to the official page.
- The Evidence AI must: cite every claim, state when evidence is conflicting or absent,
  and never give patient-specific directives — only evidence summaries for clinician judgment.
- Store NO patient-identifiable data anywhere. Calculator inputs stay on-device.
- Ward list cloud sync (owner 2026-12-11): opt-in only, end-to-end encrypted on the device
  (`lib/syncCrypto.ts`, passphrase never stored or sent); the DB accepts only the ciphertext
  envelope for `uroapp.rounding.v1` (migration 0002). MDT sheets, stents, pre-op and all
  photos never sync. Never add a patient-data key to SYNCED without `encrypted: true`.
  Referrals (`uroapp.referrals.v1`) sync the same way, under the same toggle and passphrase.
- Show a medical disclaimer at first launch; keep a visible Restore Purchases action whenever
  anything can be bought (it ships with the paywall, `VITE_PAYWALL=on` + `VITE_REVENUECAT_IOS_KEY`
  — never as a dead button). The Plans screen must keep the 3.1.2 items: plan name, length,
  billed price as the largest figure, trial terms, auto-renew wording, Terms + Privacy links.

## Build order (see /docs/PRD_v2.md for full detail)
Sprint 1 (P0, offline, no backend): IPSS ✓, PSA toolkit, PI-RADS/Bosniak/VI-RADS,
TNM quick staging, on-call emergency module (incl. TWIST), surveillance schedule generator,
pediatric essentials.
Sprint 2: convert residents to Pro — on-call + surveillance polish.
Sprint 3: Capacitor wrap → TestFlight with DSFH colleagues.
Sprint 4+: accounts + cloud sync → HCP verification → full Arabic → CME tracker → RAG.

## Working style
- For a non-trivial feature, interview me with clarifying questions BEFORE writing code.
- Keep changes scoped to what I asked; preserve existing templates/screens unless I say otherwise.
- After changes: run `npm run typecheck` and `npm run lint` before declaring done.
- One calculator/screen at a time; each must work offline and carry its citation.
