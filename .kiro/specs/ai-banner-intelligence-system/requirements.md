# Requirements Document

## Introduction

The AI Banner Intelligence System is a full-stack marketing intelligence platform that transforms campaign inputs into photorealistic, psychologically-optimized advertising banners. The system generates three distinct banner variations (Bold, Minimal, Luxury) with AI-generated imagery, engagement scoring, A/B test predictions, and actionable marketing insights. It includes user authentication, campaign history persistence, and a real-time animated generation experience.

## Glossary

- **System**: The AI Banner Intelligence System as a whole
- **Frontend**: The Next.js web application served to the user's browser
- **Backend**: The FastAPI Python server handling API requests and AI orchestration
- **AI_Pipeline**: The backend orchestrator that coordinates text generation, image generation, and psychology scoring
- **Auth_Service**: The backend component handling user registration, login, and JWT issuance
- **AuthGuard**: The frontend middleware component that protects dashboard routes
- **InputPanel**: The frontend form component for entering campaign configuration
- **BannerCard**: The frontend component that renders a single banner variant
- **InsightsPanel**: The frontend component displaying AI scores, psychology breakdown, and campaign history
- **AIThinkingOverlay**: The frontend animated component shown during banner generation
- **Text_Generator**: The backend component that produces headline, subtext, and CTA copy
- **Image_Service**: The external image generation API (Stable Diffusion or OpenAI Images)
- **Psychology_Engine**: The backend component that builds psychology context and scores banners
- **DB**: The MySQL database storing users and campaign history
- **JWT**: JSON Web Token used for authenticating API requests
- **CampaignInput**: The set of five fields (campaign name, platform, tone, audience, emotion) submitted by the user
- **BannerVariant**: A single generated banner with headline, subtext, CTA, image URL, score, A/B prediction, and weaknesses
- **GenerationResult**: The complete response from the AI Pipeline containing three BannerVariants and InsightData
- **InsightData**: The aggregated analytics object containing overall score, best platform, psychology triggers, and weaknesses

---

## Requirements

### Requirement 1: User Registration

**User Story:** As a new visitor, I want to create an account, so that I can access the banner generation dashboard and save my campaign history.

#### Acceptance Criteria

1. WHEN a user submits a signup request with a valid email and password, THE Auth_Service SHALL create a new user record and return a JWT access token
2. WHEN a signup request is received, THE Auth_Service SHALL hash the password using bcrypt with a cost factor of 12 before storing it
3. THE Auth_Service SHALL store only the bcrypt hash of the password and never the plaintext password
4. IF a signup request contains an email that already exists in the DB, THEN THE Auth_Service SHALL return a 409 Conflict response with the message "Email already registered"
5. IF a signup request contains a password shorter than 8 characters, THEN THE Auth_Service SHALL return a 422 Unprocessable Entity response with a field-level error
6. IF a signup request contains an invalid email format, THEN THE Auth_Service SHALL return a 422 Unprocessable Entity response with a field-level error
7. WHEN a user account is successfully created, THE Frontend SHALL redirect the user to the dashboard

---

### Requirement 2: User Authentication

**User Story:** As a registered user, I want to log in with my credentials, so that I can access my dashboard and campaign history.

#### Acceptance Criteria

1. WHEN a user submits a login request with a valid email and password, THE Auth_Service SHALL verify the password against the stored bcrypt hash and return a JWT access token
2. WHEN a JWT is issued, THE Auth_Service SHALL sign it with HS256 and set a 24-hour expiry
3. WHEN a JWT access token is received, THE Frontend SHALL store it in an httpOnly cookie
4. IF a login request contains an email that does not exist or a password that does not match, THEN THE Auth_Service SHALL return a 401 Unauthorized response
5. WHEN a user is successfully authenticated, THE Frontend SHALL redirect the user to the dashboard

---

### Requirement 3: Route Protection

**User Story:** As a system operator, I want dashboard routes to be protected, so that only authenticated users can access campaign generation and history features.

#### Acceptance Criteria

1. WHEN a request to a protected route is received without a valid JWT, THE AuthGuard SHALL redirect the user to the login page
2. WHEN a request to a protected route is received with an expired JWT, THE Backend SHALL return a 401 Unauthorized response with the message "Token expired"
3. WHEN the Frontend receives a 401 response, THE Frontend SHALL clear the stored JWT cookie and redirect the user to the login page
4. WHILE a valid JWT is present, THE AuthGuard SHALL pass the user context to the protected page and allow access

---

### Requirement 4: Campaign Input

**User Story:** As a marketing user, I want to configure my campaign parameters, so that the AI can generate banners tailored to my target audience and platform.

#### Acceptance Criteria

1. THE InputPanel SHALL present fields for campaign name, platform, tone, audience, and emotion
2. THE InputPanel SHALL restrict the platform field to the values: instagram, linkedin, twitter
3. THE InputPanel SHALL restrict the tone field to the values: professional, casual, exciting
4. THE InputPanel SHALL restrict the audience field to the values: youth, business, general
5. THE InputPanel SHALL restrict the emotion field to the values: urgent, luxury, friendly
6. IF a user attempts to submit the form with an empty campaign name, THEN THE InputPanel SHALL prevent submission and display a validation error
7. IF a user attempts to submit the form with a campaign name exceeding 100 characters, THEN THE InputPanel SHALL prevent submission and display a validation error
8. WHILE banner generation is in progress, THE InputPanel SHALL disable the form and display a loading state

---

### Requirement 5: AI Thinking Animation

**User Story:** As a user, I want to see an animated progress experience during generation, so that I understand the AI is actively working and the wait feels engaging.

#### Acceptance Criteria

1. WHEN banner generation begins, THE AIThinkingOverlay SHALL become active and display the sequence of thinking steps
2. THE AIThinkingOverlay SHALL display the following steps in order: "Analyzing audience...", "Understanding platform...", "Applying psychology triggers...", "Generating visuals...", "Optimizing for engagement..."
3. WHEN each thinking step completes, THE AIThinkingOverlay SHALL display a checkmark for that step and advance to the next
4. WHEN all thinking steps are complete and the API response is received, THE AIThinkingOverlay SHALL call its completion callback to trigger banner reveal

---

### Requirement 6: Banner Generation

**User Story:** As a marketing user, I want the system to generate three distinct banner variations from my campaign input, so that I can choose the style that best fits my campaign goals.

#### Acceptance Criteria

1. WHEN a generation request is received with a valid JWT and valid CampaignInput, THE AI_Pipeline SHALL return a GenerationResult containing exactly 3 BannerVariants with variant IDs: bold, minimal, luxury
2. WHEN generating banners, THE AI_Pipeline SHALL build a psychology context from the tone, audience, and emotion inputs before generating text or images
3. WHEN generating text for each variant, THE Text_Generator SHALL produce a headline of 1–60 characters, subtext of 1–120 characters, and CTA text of 1–25 characters
4. WHEN generating image prompts, THE AI_Pipeline SHALL apply variant-specific style rules: bold uses vibrant neon colors and high energy composition; minimal uses clean white space and soft shadows; luxury uses dark background and gold accents
5. WHEN generating images, THE AI_Pipeline SHALL request all three images in parallel
6. IF the Image_Service returns an error or times out, THEN THE AI_Pipeline SHALL fall back to a deterministic placeholder image URL and mark the image source as "placeholder"
7. WHEN all banners are generated, THE AI_Pipeline SHALL persist the GenerationResult to the DB and return a positive integer campaign ID

---

### Requirement 7: Psychology Scoring

**User Story:** As a marketing user, I want each banner to receive an AI-generated engagement score, so that I can objectively compare the effectiveness of each variant.

#### Acceptance Criteria

1. WHEN scoring a banner, THE Psychology_Engine SHALL compute a score as an integer in the range [0, 100]
2. WHEN computing a score, THE Psychology_Engine SHALL evaluate CTA strength (contributing 0–30 points), emotional alignment (0–25 points), platform fit (0–25 points), and audience resonance (0–20 points)
3. WHEN predicting A/B engagement, THE Psychology_Engine SHALL return a float in the range [50.0, 99.0]
4. WHEN predicting A/B engagement, THE Psychology_Engine SHALL apply a platform baseline modifier: Instagram +5%, LinkedIn +2%, Twitter +3%
5. WHEN detecting weaknesses, THE Psychology_Engine SHALL return a list of 0–3 human-readable, actionable weakness strings

---

### Requirement 8: Banner Display

**User Story:** As a marketing user, I want to view the generated banners with their scores and predictions, so that I can evaluate and select the best option.

#### Acceptance Criteria

1. WHEN a GenerationResult is received, THE Frontend SHALL render three BannerCard components, one for each variant
2. THE BannerCard SHALL display the full-bleed image background, gradient overlay, headline, subtext, and CTA text
3. THE BannerCard SHALL display the engagement score badge and A/B prediction chip for each variant
4. WHEN a user hovers over a BannerCard, THE BannerCard SHALL apply a zoom and glow shadow animation
5. WHEN a user selects a BannerCard, THE Frontend SHALL mark that card as selected and update the selected banner state

---

### Requirement 9: AI Insights Display

**User Story:** As a marketing user, I want to see AI-generated marketing insights alongside my banners, so that I can understand the psychology behind the recommendations and improve future campaigns.

#### Acceptance Criteria

1. WHEN a GenerationResult is received, THE InsightsPanel SHALL display the overall score, best platform recommendation, psychology triggers, marketing reasoning, A/B results, and detected weaknesses
2. WHILE no GenerationResult is available, THE InsightsPanel SHALL display an empty or placeholder state without errors

---

### Requirement 10: Campaign History

**User Story:** As a returning user, I want to view my past campaigns, so that I can track performance trends and revisit previous banner generations.

#### Acceptance Criteria

1. WHEN a banner generation completes successfully, THE Backend SHALL insert a record into the campaign_history table containing user ID, campaign name, platform, tone, audience, emotion, banners JSON, images JSON, score, and creation timestamp
2. WHEN a user requests their campaign history, THE Backend SHALL return only the campaigns belonging to the authenticated user, ordered by creation timestamp descending
3. THE InsightsPanel SHALL display the campaign history list with campaign name, platform, score, creation date, and thumbnail URL for each item
4. WHEN a user selects a history item, THE Frontend SHALL load and display the corresponding campaign result
5. IF the DB is unreachable during campaign save, THEN THE Backend SHALL still return the GenerationResult to the user with a null campaign ID and log the database error

---

### Requirement 11: Input Validation and Error Handling

**User Story:** As a user, I want clear error messages when something goes wrong, so that I can correct my input or understand the system status.

#### Acceptance Criteria

1. WHEN a request to the Backend contains missing required fields or invalid enum values, THE Backend SHALL return a 422 Unprocessable Entity response with field-level error details
2. WHEN the Frontend receives a 422 response, THE Frontend SHALL display inline validation errors for each affected field
3. IF a generation request is received without a valid JWT, THEN THE Backend SHALL return a 401 Unauthorized response
4. WHEN a DB connection failure occurs during campaign save, THE Backend SHALL retry the insert once before returning the result with a null campaign ID

---

### Requirement 12: Security

**User Story:** As a system operator, I want the platform to follow security best practices, so that user data and API costs are protected.

#### Acceptance Criteria

1. THE Backend SHALL configure CORS to allow requests only from the designated frontend origin in production
2. THE Backend SHALL validate all API inputs using Pydantic models and use parameterized queries or ORM methods — never raw SQL string interpolation
3. WHEN generating image prompts, THE AI_Pipeline SHALL sanitize the campaign name input to prevent prompt injection
4. THE Backend SHALL enforce a rate limit of 10 generation requests per minute per authenticated user on the /generate endpoint
5. THE Auth_Service SHALL sign all JWT tokens with HS256 and a server-side secret key

---

### Requirement 14: AI Brain Layer

**User Story:** As a marketing user, I want to see a visual representation of which AI psychology modules were activated during generation, so that I can understand the reasoning behind the banner decisions.

#### Acceptance Criteria

1. WHEN a GenerationResult is received, THE InsightsPanel SHALL render the AIBrainLayer component with the `brainData` from `InsightData`
2. THE Backend SHALL include `brain_data` in the `PsychologyContext`, with each `BrainNode.weight` and `BrainEdge.strength` as a float in [0.0, 1.0]
3. THE AIBrainLayer SHALL visually distinguish activated modules (weight > 0.5) from inactive ones using animation or color
4. WHEN a user hovers over a brain node, THE AIBrainLayer SHALL display a tooltip showing the node label and weight as a percentage
5. WHILE no GenerationResult is available, THE AIBrainLayer SHALL display a placeholder or empty state without errors

---

### Requirement 15: Score Breakdown Panel

**User Story:** As a marketing user, I want to see a detailed breakdown of my banner's score across four dimensions, so that I know exactly where to improve my campaign.

#### Acceptance Criteria

1. WHEN a GenerationResult is received, THE InsightsPanel SHALL render the ScoreBreakdownPanel showing CTA Strength (0–30), Emotional Alignment (0–25), Platform Fit (0–25), and Audience Resonance (0–20)
2. THE ScoreBreakdownPanel SHALL display each sub-score as an animated progress bar with its label and numeric value, and the sum of all sub-scores SHALL equal the total score
3. THE ScoreBreakdownPanel SHALL animate each bar from 0 to its value on mount
4. THE Backend SHALL expose the four sub-scores as part of `BannerVariant.score_breakdown` in the API response
5. WHILE no GenerationResult is available, THE ScoreBreakdownPanel SHALL display an empty or placeholder state without errors

---

### Requirement 16: Thinking Timeline

**User Story:** As a marketing user, I want to see a log of each AI thinking step with its duration after generation completes, so that I can understand how the AI spent its time.

#### Acceptance Criteria

1. WHEN banner generation completes, THE Frontend SHALL display the ThinkingTimeline component with one entry per thinking step
2. EACH timeline entry SHALL include the step label, a human-readable duration (e.g. "0.8s"), and a timestamp
3. THE Backend SHALL record the start time and duration of each pipeline step and include them in the `GenerationResult.timeline` field
4. THE Backend SHALL persist the `timeline` array in the `campaign_history` table's `timeline` JSON column
5. WHEN a user loads a past campaign from history, THE Frontend SHALL display the stored timeline for that campaign
6. THE ThinkingTimeline SHALL animate entries in with a stagger effect on first render

---

### Requirement 17: Banner Preview Modal

**User Story:** As a marketing user, I want to click a banner to open a full-screen preview with zoom, download, and share controls, so that I can inspect it in detail and share it with stakeholders.

#### Acceptance Criteria

1. WHEN a user clicks a BannerCard, THE Frontend SHALL open the BannerPreviewModal displaying the banner at full resolution instead of only selecting it
2. THE BannerPreviewModal SHALL provide zoom in and zoom out controls that scale the image between 1× and 3×
3. THE BannerPreviewModal SHALL provide a download button that triggers a file download of the banner image
4. THE BannerPreviewModal SHALL provide a share button that copies a shareable link to the user's clipboard and displays a confirmation message
5. THE BannerPreviewModal SHALL display the ScoreBreakdownPanel and the banner's weaknesses list alongside the image
6. WHEN a user clicks the backdrop or presses the Escape key, THE BannerPreviewModal SHALL close
7. THE BannerVariant interface SHALL include a `scoreBreakdown` field containing the four sub-scores for that specific variant

---

### Requirement 13: Performance

**User Story:** As a user, I want banner generation to complete within a reasonable time, so that the experience feels responsive and not frustrating.

#### Acceptance Criteria

1. WHEN generating images, THE AI_Pipeline SHALL execute all three image generation requests concurrently using async parallel execution
2. THE DB SHALL maintain a composite index on (user_id, created_at DESC) on the campaign_history table to support fast history retrieval
3. WHILE data is loading, THE Frontend SHALL display skeleton loaders so the UI remains interactive and does not block
