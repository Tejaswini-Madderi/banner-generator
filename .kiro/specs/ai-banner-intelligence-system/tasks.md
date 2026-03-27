# Implementation Plan: AI Banner Intelligence System

## Overview

Full-stack implementation using Next.js (TypeScript) for the frontend and FastAPI (Python) for the backend, with MySQL persistence and an AI pipeline for banner generation. Tasks are ordered to build incrementally: project scaffolding → auth → AI pipeline core → backend API → frontend components → integration wiring.

## Tasks

- [x] 1. Scaffold project structure and shared types
  - Initialize Next.js 14 app with TypeScript, Tailwind CSS, and Framer Motion in a `frontend/` directory
  - Initialize FastAPI project with SQLAlchemy, Pydantic v2, and pytest in a `backend/` directory
  - Define shared TypeScript interfaces: `CampaignInput`, `BannerVariant`, `GenerationResult`, `InsightData`, `HistoryItem`, `AuthUser`, `AppState`
  - Define Python Pydantic models: `CampaignInput`, `BannerVariant`, `GenerationResult`, `InsightData`
  - _Requirements: 4.1, 6.1_

- [x] 2. Set up MySQL schema and database layer
  - [x] 2.1 Create MySQL migration scripts for `users` and `campaign_history` tables
    - Include `users` table with `id`, `email`, `password`, `created_at`
    - Include `campaign_history` table with all required columns, `banners` and `images` JSON columns, and composite index `(user_id, created_at DESC)`
    - _Requirements: 1.1, 10.1, 13.2_
  - [x] 2.2 Implement SQLAlchemy async models and `get_db` session dependency
    - Wire `aiomysql` + SQLAlchemy async engine
    - _Requirements: 10.1, 12.2_

- [x] 3. Implement Auth Service (backend)
  - [x] 3.1 Implement `POST /signup` endpoint
    - Hash password with bcrypt cost factor 12 using `passlib`
    - Reject duplicate emails with 409 Conflict
    - Reject passwords < 8 chars and invalid emails with 422
    - Insert user row and return JWT
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_
  - [x] 3.2 Implement `POST /login` endpoint
    - Verify bcrypt hash, return 401 on mismatch
    - Sign JWT with HS256 and 24h expiry using `python-jose`
    - _Requirements: 2.1, 2.2, 2.4_
  - [x] 3.3 Implement `get_current_user` JWT dependency
    - Decode and validate JWT on every protected request
    - Return 401 with "Token expired" on expiry
    - _Requirements: 3.1, 3.2, 11.3_
  - [ ]* 3.4 Write property test for password storage (Property 13)
    - **Property 13: Password stored as bcrypt hash**
    - **Validates: Requirements 1.2, 1.3**
  - [ ]* 3.5 Write property test for short password rejection (Property 15)
    - **Property 15: Short password rejection**
    - **Validates: Requirements 1.5**

- [x] 4. Checkpoint — Auth service tests pass
  - Ensure all auth unit and property tests pass, ask the user if questions arise.

- [x] 5. Implement Psychology Engine (backend)
  - [x] 5.1 Implement `build_psychology_context(tone, audience, emotion) -> PsychologyContext`
    - Return `PsychologyContext` with non-null `primary_trigger`, `urgency_level` ∈ [0.0, 1.0], and non-empty `color_psychology` list
    - _Requirements: 6.2_
  - [x] 5.2 Implement `score_banner(text_variant, image_url, input, psych_context) -> int`
    - CTA strength 0–30, emotional alignment 0–25, platform fit 0–25, audience resonance 0–20
    - Assert final score ∈ [0, 100]
    - _Requirements: 7.1, 7.2_
  - [ ]* 5.3 Write property test for score range invariant (Property 6)
    - **Property 6: Score range invariant — sub-scores sum equals total, total ∈ [0, 100]**
    - **Validates: Requirements 7.1, 7.2**
  - [x] 5.4 Implement `predict_ab_engagement(score, platform) -> float`
    - Return float ∈ [50.0, 99.0] with platform modifiers: Instagram +5%, LinkedIn +2%, Twitter +3%
    - _Requirements: 7.3, 7.4_
  - [ ]* 5.5 Write property test for A/B prediction range and platform modifier (Property 7)
    - **Property 7: A/B prediction range and platform modifier**
    - **Validates: Requirements 7.3, 7.4**
  - [x] 5.6 Implement `detect_weaknesses(text_variant, input) -> list[str]`
    - Return 0–3 human-readable actionable strings
    - _Requirements: 7.5_
  - [ ]* 5.7 Write property test for weakness list cardinality (Property 8)
    - **Property 8: Weakness list cardinality ∈ [0, 3]**
    - **Validates: Requirements 7.5**

- [x] 6. Implement Text Generator (backend)
  - [x] 6.1 Implement `generate_text(campaign_name, style_rules, psych_context) -> TextVariant`
    - Extract keywords, select headline template, generate subtext and CTA
    - Assert headline ≤ 60 chars, subtext ≤ 120 chars, CTA ≤ 25 chars
    - _Requirements: 6.3_
  - [ ]* 6.2 Write property test for text field length constraints (Property 2)
    - **Property 2: Text field length constraints — headline 1–60, subtext 1–120, CTA 1–25**
    - **Validates: Requirements 6.3**

- [x] 7. Implement Image Prompt Engineer and Image Service (backend)
  - [x] 7.1 Implement `build_image_prompt(input, variant_id, psych_context) -> str`
    - Apply variant-specific style rules: bold=neon/energy, minimal=white-space/soft-shadow, luxury=dark/gold
    - Sanitize `campaign_name` to strip prompt injection patterns
    - Assert prompt length > 20
    - _Requirements: 6.4, 12.3_
  - [ ]* 7.2 Write property test for image prompt variant style rules (Property 3)
    - **Property 3: Image prompt variant style rules — bold contains neon/energy keywords, minimal contains white-space/soft-shadow, luxury contains dark/gold**
    - **Validates: Requirements 6.4**
  - [ ]* 7.3 Write property test for prompt injection sanitization (Property 16)
    - **Property 16: Prompt injection sanitization — injected instruction text not present verbatim in output**
    - **Validates: Requirements 12.3**
  - [x] 7.4 Implement `parallel_generate_images(prompts) -> list[str]`
    - Use `asyncio.gather()` to request all 3 images concurrently
    - On Image_Service error/timeout, fall back to deterministic placeholder URL and mark `image_source: "placeholder"`
    - Assert output length == 3 and each URL starts with "http"
    - _Requirements: 6.5, 6.6, 13.1_
  - [ ]* 7.5 Write property test for image fallback valid URL (Property 4)
    - **Property 4: Image fallback — valid URL always present starting with "http"**
    - **Validates: Requirements 6.6**

- [x] 8. Implement AI Pipeline Orchestrator (backend)
  - [x] 8.1 Implement `orchestrate(input, user_id, db) -> GenerationResult`
    - Wire `build_psychology_context` → `generate_text` (×3) → `build_image_prompt` (×3) → `parallel_generate_images` → `score_banner` (×3) → `detect_weaknesses` (×3) → `predict_ab_engagement` (×3) → `build_insights` → `db.insert_campaign`
    - Assert result contains exactly 3 variants with IDs {bold, minimal, luxury}
    - On DB failure: retry once, return result with `campaign_id: null`, log error
    - _Requirements: 6.1, 6.2, 6.7, 10.1, 10.5, 11.4_
  - [ ]* 8.2 Write property test for generation invariant (Property 1)
    - **Property 1: Generation invariant — exactly 3 variants with IDs {bold, minimal, luxury}**
    - **Validates: Requirements 6.1**
  - [ ]* 8.3 Write property test for campaign persistence (Property 5)
    - **Property 5: Campaign persistence — positive campaign ID on success**
    - **Validates: Requirements 6.7, 10.1**

- [x] 9. Implement Backend API routes
  - [x] 9.1 Implement `POST /generate` route
    - Require valid JWT via `get_current_user` dependency
    - Validate `CampaignInput` with Pydantic (422 on invalid enum or missing fields)
    - Enforce rate limit of 10 requests/minute per user
    - Call `orchestrate()` and return `GenerationResult`
    - _Requirements: 6.1, 11.1, 12.4_
  - [ ]* 9.2 Write property test for input validation rejects invalid enum values (Property 14)
    - **Property 14: Input validation rejects invalid enum values — returns 422 with field-level errors**
    - **Validates: Requirements 4.2, 4.3, 4.4, 4.5, 11.1**
  - [x] 9.3 Implement `GET /history` route
    - Require valid JWT, return campaigns for authenticated user only, ordered by `created_at DESC`
    - _Requirements: 10.2_
  - [ ]* 9.4 Write property test for history isolation and ordering (Property 11)
    - **Property 11: History isolation and ordering — only user's campaigns, descending by timestamp**
    - **Validates: Requirements 10.2**
  - [x] 9.5 Configure CORS to allow only the frontend origin in production
    - _Requirements: 12.1_
  - [ ]* 9.6 Write property test for unauthenticated requests rejected (Property 12)
    - **Property 12: Unauthenticated requests always rejected — 401 on missing/invalid JWT**
    - **Validates: Requirements 3.1, 11.3**

- [x] 10. Checkpoint — Backend fully wired and all tests pass
  - Ensure all backend unit, property, and integration tests pass, ask the user if questions arise.

- [x] 11. Implement Frontend Auth pages and AuthGuard
  - [x] 11.1 Create `/login` and `/signup` pages with form validation using `react-hook-form` + `zod`
    - Validate email format and password ≥ 8 chars client-side
    - Display inline field-level errors on 422 responses
    - On success, store JWT in httpOnly cookie and redirect to `/dashboard`
    - _Requirements: 1.6, 1.7, 2.3, 2.5, 11.2_
  - [x] 11.2 Implement Next.js middleware `AuthGuard`
    - Read JWT from httpOnly cookie on every request to protected routes
    - Redirect to `/login` if token missing or expired
    - On 401 response, clear cookie and redirect to `/login`
    - _Requirements: 3.1, 3.3, 3.4_

- [x] 12. Implement InputPanel component (frontend)
  - Create `InputPanel` with fields for campaign name, platform, tone, audience, emotion
  - Restrict enum fields to defined values via select elements
  - Validate campaign name: non-empty, max 100 chars
  - Disable form and show loading state while `isGenerating` is true
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

- [x] 13. Implement AIThinkingOverlay component (frontend)
  - Render the 5 thinking steps in sequence with Framer Motion stagger animations
  - Show checkmark per completed step, advance to next step on timer
  - Call `onComplete` callback when all steps finish and API response is received
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 14. Implement BannerCard component (frontend)
  - [x] 14.1 Render full-bleed image background, gradient overlay, headline, subtext, CTA text
    - Apply variant-specific typography and color scheme
    - _Requirements: 8.1, 8.2_
  - [x] 14.2 Add engagement score badge and A/B prediction chip
    - _Requirements: 8.3_
  - [x] 14.3 Add hover zoom + glow shadow animation via Framer Motion
    - Handle `onSelect` callback to update selected banner state
    - _Requirements: 8.4, 8.5_
  - [ ]* 14.4 Write property test for BannerCard renders all required fields (Property 9)
    - **Property 9: BannerCard renders all required fields — image, gradient, headline, subtext, CTA, score badge, A/B chip**
    - **Validates: Requirements 8.2, 8.3**

- [x] 15. Implement InsightsPanel component (frontend)
  - [x] 15.1 Render overall score, best platform, psychology triggers, marketing reasoning, A/B results, and weaknesses from `InsightData`
    - Show placeholder/empty state when no `GenerationResult` is available
    - _Requirements: 9.1, 9.2_
  - [x] 15.2 Render campaign history list with campaign name, platform, score, creation date, and thumbnail URL
    - Handle `onHistorySelect` callback to load a past campaign result
    - _Requirements: 10.3, 10.4_
  - [ ]* 15.3 Write property test for InsightsPanel renders all required fields (Property 10)
    - **Property 10: InsightsPanel renders all required insight and history fields**
    - **Validates: Requirements 9.1, 10.3**

- [x] 16. Implement Dashboard page and wire all components together
  - [x] 16.1 Create `/dashboard` page with 3-column layout: InputPanel | BannerOutput | InsightsPanel
    - Manage `AppState` (user, currentCampaign, generationResult, isGenerating, thinkingStep, history, selectedBanner)
    - _Requirements: 8.1_
  - [x] 16.2 Wire `onGenerate` callback: call `POST /generate`, activate `AIThinkingOverlay`, on response set `generationResult` and prepend to history
    - Use axios with JWT interceptor; on 401 clear cookie and redirect to `/login`
    - _Requirements: 6.1, 3.3_
  - [x] 16.3 Wire `GET /history` on dashboard mount to populate history list in InsightsPanel
    - Display skeleton loaders while history is loading
    - _Requirements: 10.2, 10.3, 13.3_
  - [x] 16.4 Wire `onHistorySelect` to load and display a past campaign result
    - _Requirements: 10.4_

- [x] 17. Final checkpoint — Full integration tests pass
  - Ensure all tests pass end-to-end: auth flow, generation flow, history retrieval, and error handling, ask the user if questions arise.

- [-] 18. Implement AI Brain Layer (backend + frontend)
  - [ ] 18.1 Extend `PsychologyContext` and `build_psychology_context` to produce `AIBrainData`
    - Add `BrainNode` and `BrainEdge` Pydantic models with `weight` and `strength` floats in [0.0, 1.0]
    - Populate `activated_modules` list with node IDs where weight > 0.5
    - Include `brain_data` in `InsightData` returned by `build_insights`
    - _Requirements: 14.1, 14.2_
  - [ ]* 18.2 Write property test for brain node weight normalization (Property 17)
    - **Property 17: Brain node weights are normalized — all weights and strengths ∈ [0.0, 1.0]**
    - **Validates: Requirements 14.2**
  - [ ] 18.3 Implement `AIBrainLayer` React component
    - Render nodes as Framer Motion animated circles sized by weight, connected by SVG edges
    - Pulse-animate nodes in `activatedModules`; show tooltip on hover with label and weight %
    - Display placeholder state when `brainData` is null
    - _Requirements: 14.1, 14.3, 14.4, 14.5_
  - [ ] 18.4 Wire `AIBrainLayer` into `InsightsPanel` using `brainData` from `InsightData`
    - _Requirements: 14.1_

- [-] 19. Implement Score Breakdown Panel (backend + frontend)
  - [ ] 19.1 Extend `score_banner` to return a `ScoreBreakdown` object alongside the total score
    - Add `ScoreBreakdown` Pydantic model with `cta_strength`, `emotional_alignment`, `platform_fit`, `audience_resonance`, `total`
    - Attach `score_breakdown` to each `BannerVariant` in the API response
    - _Requirements: 15.4_
  - [ ]* 19.2 Write property test for score breakdown sub-scores sum (Property 18)
    - **Property 18: Score breakdown sub-scores sum to total, each within defined max**
    - **Validates: Requirements 15.1, 15.2**
  - [ ] 19.3 Implement `ScoreBreakdownPanel` React component
    - Render four labeled animated progress bars (Framer Motion spring from 0 to value)
    - Display numeric value and label per bar; show total score at top
    - Show empty/placeholder state when `breakdown` is null
    - _Requirements: 15.1, 15.2, 15.3, 15.5_
  - [ ] 19.4 Wire `ScoreBreakdownPanel` into `InsightsPanel` using `scoreBreakdown` from `InsightData`
    - _Requirements: 15.1_

- [-] 20. Implement Thinking Timeline (backend + frontend)
  - [ ] 20.1 Instrument the AI Pipeline orchestrator to record step timings
    - Capture `started_at` and `duration_ms` for each pipeline step
    - Add `TimelineEntry` Pydantic model and include `timeline: list[TimelineEntry]` in `GenerationResult`
    - _Requirements: 16.3_
  - [ ] 20.2 Persist `timeline` JSON column in `campaign_history`
    - Add `timeline` JSON column to the `campaign_history` table migration
    - Save `timeline` array when inserting a campaign record
    - _Requirements: 16.4_
  - [ ]* 20.3 Write property test for timeline entries covering all thinking steps (Property 19)
    - **Property 19: Timeline entries cover all thinking steps — one entry per step, durationMs ≥ 0**
    - **Validates: Requirements 16.2**
  - [ ] 20.4 Implement `ThinkingTimeline` React component
    - Render a vertical list of entries with step label, formatted duration, and timestamp
    - Stagger-animate entries on first render using Framer Motion
    - _Requirements: 16.1, 16.2, 16.6_
  - [ ] 20.5 Wire `ThinkingTimeline` into the Dashboard: show after generation completes and when loading a history item
    - Store `timeline` in `AppState.thinkingTimeline`; populate from history when a past campaign is selected
    - _Requirements: 16.1, 16.5_

- [x] 21. Implement Banner Preview Modal (frontend)
  - [ ] 21.1 Extend `BannerVariant` TypeScript interface with `scoreBreakdown: ScoreBreakdown`
    - Map `score_breakdown` from backend response into each `BannerVariant`
    - _Requirements: 17.7_
  - [ ] 21.2 Implement `BannerPreviewModal` React component
    - Render full-resolution banner image in a centered modal overlay with backdrop
    - Add zoom in/out controls using Framer Motion scale (1×–3×)
    - Add download button using `<a download href={imageUrl}>`
    - Add share button using `navigator.clipboard.writeText` with confirmation toast
    - Render `ScoreBreakdownPanel` and weaknesses list alongside the image
    - Close on backdrop click or Escape key
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_
  - [ ]* 21.3 Write property test for BannerPreviewModal renders all required controls (Property 20)
    - **Property 20: BannerPreviewModal renders all required controls — image, zoom, download, share, breakdown, weaknesses**
    - **Validates: Requirements 17.2, 17.3, 17.4, 17.5**
  - [ ] 21.4 Wire `BannerPreviewModal` into `BannerCard` and Dashboard
    - Change `BannerCard.onSelect` to open the modal instead of only setting selected state
    - Store `previewBanner` in `AppState`; pass to modal; clear on close
    - _Requirements: 17.1_

- [ ] 22. Final checkpoint — New features integrated and all tests pass
  - Ensure all tests pass including new property tests 17–20, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use `hypothesis` (Python backend) and `fast-check` (TypeScript frontend)
- Checkpoints at tasks 4, 10, 17, and 22 ensure incremental validation before moving to the next phase
- Tasks 18–22 implement the four new features: AI Brain Layer, Score Breakdown, Thinking Timeline, and Banner Preview Modal
