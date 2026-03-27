# Design Document: AI Banner Intelligence System

## Overview

The AI Banner Intelligence System is a full-stack marketing intelligence platform that transforms campaign inputs into photorealistic, psychologically-optimized advertising banners. Unlike simple design tools, it acts as an AI marketing strategist — analyzing audience psychology, platform context, and emotional triggers to generate three distinct banner variations (Bold, Minimal, Luxury) complete with AI-generated imagery, engagement scoring, A/B test predictions, and actionable marketing insights.

The system is built on a Next.js frontend with a dark futuristic UI, a FastAPI backend with MySQL persistence, and an AI pipeline that orchestrates text generation, image prompt engineering, and psychology-based scoring. Every campaign is stored with full history, enabling users to track performance trends and revisit past work.

The architecture is designed to feel like a living AI assistant — not a form that spits out cards. The "AI Thinking" experience, real-time step animations, glassmorphism panels, and particle backgrounds all serve to reinforce the intelligence narrative and differentiate the product from commodity design tools.

---

## Architecture

```mermaid
graph TD
    subgraph Frontend ["Frontend (Next.js + Tailwind + Framer Motion)"]
        AUTH[Auth Pages\nLogin / Signup]
        DASH[Dashboard\n3-Column Layout]
        INPUT[Input Panel\nCampaign Form]
        OUTPUT[Banner Output\nCenter Panel]
        INSIGHTS[Insights + History\nRight Panel]
        THINKING[AI Thinking\nStep Animator]
    end

    subgraph Backend ["Backend (FastAPI + Python)"]
        API_AUTH[Auth Router\n/signup /login]
        API_GEN[Generate Router\n/generate]
        API_HIST[History Router\n/history]
        AI_PIPE[AI Pipeline\nOrchestrator]
        TEXT_GEN[Text Generator\nHeadline + CTA]
        IMG_GEN[Image Prompt\nEngineer]
        PSYCH[Psychology\nScoring Engine]
        JWT[JWT Middleware]
    end

    subgraph DB ["MySQL Database"]
        USERS[(users)]
        CAMPAIGNS[(campaign_history)]
    end

    subgraph External ["External AI Services"]
        SD[Stable Diffusion\nor OpenAI Images]
        LLM[LLM API\nor Custom Logic]
    end

    AUTH -->|POST /signup /login| API_AUTH
    DASH --> INPUT
    DASH --> OUTPUT
    DASH --> INSIGHTS
    INPUT -->|POST /generate + JWT| API_GEN
    INSIGHTS -->|GET /history + JWT| API_HIST

    API_AUTH --> USERS
    API_GEN --> JWT
    JWT --> AI_PIPE
    AI_PIPE --> TEXT_GEN
    AI_PIPE --> IMG_GEN
    AI_PIPE --> PSYCH
    TEXT_GEN --> LLM
    IMG_GEN --> SD
    AI_PIPE --> CAMPAIGNS
    API_HIST --> CAMPAIGNS
    CAMPAIGNS --> USERS
```

---

## Sequence Diagrams

### Banner Generation Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as FastAPI
    participant PIPE as AI Pipeline
    participant IMG as Image Service
    participant DB as MySQL

    U->>FE: Fill form + click Generate 🚀
    FE->>FE: Start AI Thinking animation
    FE->>API: POST /generate {campaign, platform, tone, audience, emotion}
    API->>API: Validate JWT token
    API->>PIPE: orchestrate(campaign_input)
    
    PIPE->>PIPE: analyze_audience(audience, emotion)
    PIPE->>PIPE: apply_psychology_triggers(tone, emotion)
    PIPE->>PIPE: generate_text_variants(platform, tone, audience)
    PIPE->>IMG: generate_image(prompt_bold)
    PIPE->>IMG: generate_image(prompt_minimal)
    PIPE->>IMG: generate_image(prompt_luxury)
    IMG-->>PIPE: image_urls[3]
    
    PIPE->>PIPE: score_banners(variants)
    PIPE->>PIPE: detect_weaknesses(variants)
    PIPE->>PIPE: ab_test_prediction(variants)
    
    PIPE-->>API: BannerResult{banners[3], insights, score}
    API->>DB: INSERT campaign_history
    API-->>FE: 200 OK {banners, insights, history_id}
    
    FE->>FE: Complete AI Thinking steps
    FE->>U: Reveal banners with animation
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as FastAPI
    participant DB as MySQL

    U->>FE: Enter email + password
    FE->>API: POST /signup or /login
    API->>DB: Query users WHERE email=?
    DB-->>API: user row or null
    
    alt Signup
        API->>API: bcrypt.hash(password)
        API->>DB: INSERT INTO users
        DB-->>API: new user id
    else Login
        API->>API: bcrypt.verify(password, hash)
    end
    
    API->>API: jwt.sign({user_id, email})
    API-->>FE: {access_token, user}
    FE->>FE: Store token in httpOnly cookie
    FE->>U: Redirect to /dashboard
```

---

## Components and Interfaces

### Component 1: AuthGuard (Frontend)

**Purpose**: Protects dashboard routes; redirects unauthenticated users to `/login`

**Interface**:
```typescript
interface AuthGuardProps {
  children: React.ReactNode
}

// Next.js middleware pattern
export function middleware(request: NextRequest): NextResponse
```

**Responsibilities**:
- Read JWT from httpOnly cookie on every request
- Redirect to `/login` if token missing or expired
- Pass user context to protected pages via server-side props

---

### Component 2: InputPanel (Frontend)

**Purpose**: Campaign configuration form — left column of dashboard

**Interface**:
```typescript
interface CampaignInput {
  campaignName: string
  platform: 'instagram' | 'linkedin' | 'twitter'
  tone: 'professional' | 'casual' | 'exciting'
  audience: 'youth' | 'business' | 'general'
  emotion: 'urgent' | 'luxury' | 'friendly'
}

interface InputPanelProps {
  onGenerate: (input: CampaignInput) => Promise<void>
  isGenerating: boolean
}
```

**Responsibilities**:
- Render all 5 campaign fields as styled select/input components
- Disable form and show loading state during generation
- Trigger `onGenerate` callback with validated form data

---

### Component 3: AIThinkingOverlay (Frontend)

**Purpose**: Animated step-by-step "AI is thinking" experience shown during generation

**Interface**:
```typescript
interface ThinkingStep {
  id: string
  label: string
  durationMs: number
}

interface AIThinkingProps {
  isActive: boolean
  onComplete: () => void
}

const THINKING_STEPS: ThinkingStep[] = [
  { id: 'audience',   label: 'Analyzing audience...',           durationMs: 800  },
  { id: 'platform',   label: 'Understanding platform...',       durationMs: 700  },
  { id: 'psychology', label: 'Applying psychology triggers...', durationMs: 900  },
  { id: 'visuals',    label: 'Generating visuals...',           durationMs: 1200 },
  { id: 'optimize',   label: 'Optimizing for engagement...',    durationMs: 600  },
]
```

**Responsibilities**:
- Sequence through steps with Framer Motion stagger animations
- Show checkmark on completion of each step
- Call `onComplete` when all steps finish (synced with API response)

---

### Component 4: BannerCard (Frontend)

**Purpose**: Renders a single photorealistic banner with full image background, gradient overlay, headline, subtext, and CTA

**Interface**:
```typescript
interface BannerVariant {
  id: 'bold' | 'minimal' | 'luxury'
  label: string
  headline: string
  subtext: string
  ctaText: string
  imageUrl: string
  gradientStyle: string   // CSS gradient string
  score: number           // 0-100
  abPrediction: number    // engagement % prediction
  weaknesses: string[]
}

interface BannerCardProps {
  banner: BannerVariant
  isSelected: boolean
  onSelect: (id: string) => void
}
```

**Responsibilities**:
- Render full-bleed image background with overlay gradient
- Apply variant-specific typography and color scheme
- Show hover zoom + glow shadow via Framer Motion
- Display score badge and A/B prediction chip

---

### Component 5: InsightsPanel (Frontend)

**Purpose**: Right column — shows AI score, psychology breakdown, platform recommendation, and campaign history

**Interface**:
```typescript
interface InsightData {
  overallScore: number
  bestPlatform: string
  psychologyTriggers: PsychologyTrigger[]
  marketingReasoning: string
  abResults: ABResult[]
  weaknesses: string[]
}

interface HistoryItem {
  id: number
  campaignName: string
  platform: string
  score: number
  createdAt: string
  thumbnailUrl: string
}

interface InsightsPanelProps {
  insights: InsightData | null
  history: HistoryItem[]
  onHistorySelect: (id: number) => void
}
```

---

### Component 6: AI Pipeline (Backend)

**Purpose**: Orchestrates text generation, image prompt engineering, psychology scoring, and A/B prediction

**Interface**:
```python
class CampaignInput(BaseModel):
    campaign_name: str
    platform: Literal["instagram", "linkedin", "twitter"]
    tone: Literal["professional", "casual", "exciting"]
    audience: Literal["youth", "business", "general"]
    emotion: Literal["urgent", "luxury", "friendly"]

class BannerVariant(BaseModel):
    variant_id: str          # bold | minimal | luxury
    headline: str
    subtext: str
    cta_text: str
    image_url: str
    image_prompt: str
    gradient_style: str
    score: int
    ab_prediction: float
    weaknesses: list[str]

class GenerationResult(BaseModel):
    banners: list[BannerVariant]
    insights: InsightData
    campaign_id: int

async def orchestrate(input: CampaignInput, user_id: int) -> GenerationResult: ...
```

---

## Data Models

### MySQL: users

```sql
CREATE TABLE users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,  -- bcrypt hash
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### MySQL: campaign_history

```sql
CREATE TABLE campaign_history (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NOT NULL,
    campaign_name   VARCHAR(255) NOT NULL,
    platform        VARCHAR(50)  NOT NULL,
    tone            VARCHAR(50)  NOT NULL,
    audience        VARCHAR(50)  NOT NULL,
    emotion         VARCHAR(50)  NOT NULL,
    banners         JSON         NOT NULL,   -- array of BannerVariant objects
    images          JSON         NOT NULL,   -- array of image URLs
    score           INT          NOT NULL,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_created (user_id, created_at DESC)
);
```

### TypeScript: Frontend State

```typescript
interface AppState {
  user: AuthUser | null
  currentCampaign: CampaignInput | null
  generationResult: GenerationResult | null
  isGenerating: boolean
  thinkingStep: number
  history: HistoryItem[]
  selectedBanner: string | null
}

interface AuthUser {
  id: number
  email: string
  accessToken: string
}
```

**Validation Rules**:
- `campaign_name`: non-empty, max 100 chars
- `email`: valid email format, unique in DB
- `password`: min 8 chars, stored as bcrypt hash (rounds=12)
- `score`: integer 0–100
- `banners` JSON: always array of exactly 3 BannerVariant objects

---

## Algorithmic Pseudocode

### Main Generation Algorithm

```pascal
ALGORITHM orchestrate(input, user_id)
INPUT: input of type CampaignInput, user_id of type int
OUTPUT: result of type GenerationResult

PRECONDITIONS:
  - input.campaign_name is non-empty
  - input.platform IN {instagram, linkedin, twitter}
  - user_id references a valid user in DB

POSTCONDITIONS:
  - result.banners has exactly 3 variants: bold, minimal, luxury
  - each banner has a non-empty image_url
  - result is persisted to campaign_history
  - result.insights.overall_score IN [0, 100]

BEGIN
  // Step 1: Build psychology context
  psych_context ← build_psychology_context(input.tone, input.audience, input.emotion)
  
  // Step 2: Generate text for 3 variants
  FOR each variant_id IN [bold, minimal, luxury] DO
    style_rules ← get_style_rules(variant_id, input.platform, input.tone, input.audience)
    text[variant_id] ← generate_text(input.campaign_name, style_rules, psych_context)
  END FOR
  
  // Step 3: Build image prompts and generate images (parallel)
  FOR each variant_id IN [bold, minimal, luxury] DO
    prompt[variant_id] ← build_image_prompt(input, variant_id, psych_context)
  END FOR
  
  images ← await parallel_generate_images([prompt.bold, prompt.minimal, prompt.luxury])
  
  // Step 4: Score each banner
  FOR each variant_id IN [bold, minimal, luxury] DO
    score[variant_id] ← score_banner(text[variant_id], images[variant_id], input, psych_context)
    weaknesses[variant_id] ← detect_weaknesses(text[variant_id], input)
    ab_pred[variant_id] ← predict_ab_engagement(score[variant_id], input.platform)
  END FOR
  
  // Step 5: Assemble result
  banners ← assemble_banner_variants(text, images, score, weaknesses, ab_pred, input)
  insights ← build_insights(banners, input, psych_context)
  
  // Step 6: Persist
  campaign_id ← db.insert_campaign(user_id, input, banners, insights)
  
  ASSERT LENGTH(result.banners) = 3
  ASSERT campaign_id > 0
  
  RETURN GenerationResult(banners, insights, campaign_id)
END
```

**Loop Invariants**:
- After each variant iteration: all previously generated text variants are non-empty
- After image generation: `images` array length equals number of prompts submitted

---

### Image Prompt Engineering Algorithm

```pascal
ALGORITHM build_image_prompt(input, variant_id, psych_context)
INPUT: input CampaignInput, variant_id string, psych_context PsychologyContext
OUTPUT: prompt string

PRECONDITIONS:
  - variant_id IN {bold, minimal, luxury}
  - input.campaign_name is non-empty

POSTCONDITIONS:
  - prompt is a non-empty string suitable for image generation API
  - prompt reflects variant aesthetic rules
  - prompt includes cinematic/advertising style suffixes

BEGIN
  base ← extract_visual_subject(input.campaign_name)
  
  IF variant_id = bold THEN
    style ← "vibrant neon colors, high energy, dynamic composition, bright lighting"
    mood  ← map_emotion_to_visual(input.emotion, "bold")
  ELSE IF variant_id = minimal THEN
    style ← "clean white space, minimal elements, soft shadows, modern typography"
    mood  ← map_emotion_to_visual(input.emotion, "minimal")
  ELSE  // luxury
    style ← "dark background, gold accents, elegant composition, premium feel"
    mood  ← map_emotion_to_visual(input.emotion, "luxury")
  END IF
  
  platform_suffix ← get_platform_visual_suffix(input.platform)
  quality_suffix  ← "cinematic lighting, depth of field, ultra realistic advertising style, 8k"
  
  prompt ← CONCAT(base, ", ", style, ", ", mood, ", ", platform_suffix, ", ", quality_suffix)
  
  ASSERT LENGTH(prompt) > 20
  RETURN prompt
END
```

---

### Psychology Scoring Algorithm

```pascal
ALGORITHM score_banner(text_variant, image_url, input, psych_context)
INPUT: text_variant TextVariant, image_url string, input CampaignInput, psych_context PsychologyContext
OUTPUT: score integer IN [0, 100]

PRECONDITIONS:
  - text_variant.headline is non-empty
  - text_variant.cta_text is non-empty
  - image_url is a valid URL

POSTCONDITIONS:
  - score is integer in range [0, 100]
  - score reflects CTA strength, emotional alignment, platform fit

BEGIN
  score ← 0
  
  // CTA strength (0-30 points)
  cta_score ← evaluate_cta_strength(text_variant.cta_text)
  score ← score + cta_score
  
  // Emotional alignment (0-25 points)
  emotion_score ← evaluate_emotion_alignment(text_variant, input.emotion, psych_context)
  score ← score + emotion_score
  
  // Platform fit (0-25 points)
  platform_score ← evaluate_platform_fit(text_variant, input.platform)
  score ← score + platform_score
  
  // Audience resonance (0-20 points)
  audience_score ← evaluate_audience_resonance(text_variant, input.audience)
  score ← score + audience_score
  
  ASSERT score >= 0 AND score <= 100
  RETURN score
END
```

---

### Text Generation Algorithm

```pascal
ALGORITHM generate_text(campaign_name, style_rules, psych_context)
INPUT: campaign_name string, style_rules StyleRules, psych_context PsychologyContext
OUTPUT: text_variant TextVariant

PRECONDITIONS:
  - campaign_name is non-empty
  - style_rules contains headline_style, cta_style, subtext_style

POSTCONDITIONS:
  - text_variant.headline is non-empty, max 60 chars
  - text_variant.subtext is non-empty, max 120 chars
  - text_variant.cta_text is non-empty, max 25 chars

BEGIN
  // Extract keywords from campaign name
  keywords ← extract_keywords(campaign_name)
  
  // Select headline template based on style + psychology
  headline_template ← select_template(
    style_rules.headline_style,
    psych_context.primary_trigger,
    keywords
  )
  headline ← interpolate_template(headline_template, keywords, psych_context)
  
  // Generate subtext supporting the headline
  subtext ← generate_supporting_text(headline, style_rules.subtext_style, psych_context)
  
  // Generate CTA with urgency/action alignment
  cta_text ← generate_cta(style_rules.cta_style, psych_context.urgency_level)
  
  ASSERT LENGTH(headline) <= 60
  ASSERT LENGTH(subtext) <= 120
  ASSERT LENGTH(cta_text) <= 25
  
  RETURN TextVariant(headline, subtext, cta_text)
END
```

---

## Key Functions with Formal Specifications

### `build_psychology_context(tone, audience, emotion)`

```python
def build_psychology_context(
    tone: str,
    audience: str,
    emotion: str
) -> PsychologyContext
```

**Preconditions:**
- `tone` ∈ {professional, casual, exciting}
- `audience` ∈ {youth, business, general}
- `emotion` ∈ {urgent, luxury, friendly}

**Postconditions:**
- Returns `PsychologyContext` with non-null `primary_trigger`, `urgency_level`, `color_psychology`
- `urgency_level` ∈ [0.0, 1.0]
- `color_psychology` is a non-empty list of hex color strings

---

### `parallel_generate_images(prompts)`

```python
async def parallel_generate_images(
    prompts: list[str]
) -> list[str]  # list of image URLs
```

**Preconditions:**
- `len(prompts) == 3`
- Each prompt is a non-empty string

**Postconditions:**
- Returns list of exactly 3 image URLs
- Each URL is accessible (HTTP 200) or is a valid placeholder URL
- If external API fails, falls back to deterministic placeholder image URL

**Loop Invariants:**
- All previously resolved image tasks remain valid throughout async gather

---

### `detect_weaknesses(text_variant, input)`

```python
def detect_weaknesses(
    text_variant: TextVariant,
    input: CampaignInput
) -> list[str]
```

**Preconditions:**
- `text_variant.cta_text` is non-empty

**Postconditions:**
- Returns list of 0–3 weakness strings
- Each weakness string is human-readable and actionable
- Returns empty list if no weaknesses detected

---

### `predict_ab_engagement(score, platform)`

```python
def predict_ab_engagement(
    score: int,
    platform: str
) -> float  # engagement percentage 0.0-100.0
```

**Preconditions:**
- `score` ∈ [0, 100]
- `platform` ∈ {instagram, linkedin, twitter}

**Postconditions:**
- Returns float in range [50.0, 99.0]
- Higher score → higher predicted engagement
- Platform modifier applied: Instagram +5%, LinkedIn +2%, Twitter +3% baseline

---

## Example Usage

```typescript
// Frontend: trigger generation
const handleGenerate = async (input: CampaignInput) => {
  setIsGenerating(true)
  setThinkingStep(0)

  try {
    const result = await api.post<GenerationResult>('/generate', input)
    setGenerationResult(result.data)
    setHistory(prev => [result.data.historyItem, ...prev])
  } finally {
    setIsGenerating(false)
  }
}

// Backend: FastAPI route
@router.post("/generate", response_model=GenerationResult)
async def generate_banners(
    input: CampaignInput,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await orchestrate(input, current_user.id, db)
    return result

// Backend: image prompt example
# Input: campaign="Diwali Sale", tone="exciting", audience="youth", variant="bold"
# Output prompt:
"Photorealistic festive Diwali scene, glowing diyas and fireworks, shopping vibe,
vibrant neon colors, high energy, dynamic composition, bright lighting,
youth culture aesthetic, eye-catching Instagram ad composition,
cinematic lighting, depth of field, ultra realistic advertising style, 8k"
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Generation invariant — exactly 3 variants with correct IDs

*For any* valid CampaignInput, the AI Pipeline must return a GenerationResult containing exactly 3 BannerVariants, and the set of variant IDs must be exactly {bold, minimal, luxury}.

**Validates: Requirements 6.1**

### Property 2: Text field length constraints

*For any* valid CampaignInput, every generated BannerVariant must have a headline of 1–60 characters, subtext of 1–120 characters, and CTA text of 1–25 characters.

**Validates: Requirements 6.3**

### Property 3: Image prompt variant style rules

*For any* valid CampaignInput, the image prompt generated for the bold variant must contain neon/energy style keywords, the minimal variant prompt must contain white-space/soft-shadow keywords, and the luxury variant prompt must contain dark-background/gold-accent keywords.

**Validates: Requirements 6.4**

### Property 4: Image fallback — valid URL always present

*For any* banner generation where the Image_Service returns an error or timeout, the resulting BannerVariant must still contain an image URL that starts with "http".

**Validates: Requirements 6.6**

### Property 5: Campaign persistence — positive campaign ID on success

*For any* successful banner generation with a reachable DB, the returned campaign ID must be a positive integer greater than zero.

**Validates: Requirements 6.7, 10.1**

### Property 6: Score range invariant

*For any* BannerVariant, the psychology score must be an integer in the range [0, 100], and the sum of CTA strength (0–30), emotional alignment (0–25), platform fit (0–25), and audience resonance (0–20) sub-scores must equal the total score.

**Validates: Requirements 7.1, 7.2**

### Property 7: A/B prediction range and platform modifier

*For any* score in [0, 100] and any valid platform, the predicted A/B engagement must be a float in [50.0, 99.0], and changing the platform input must shift the prediction by the specified baseline modifier (Instagram +5%, LinkedIn +2%, Twitter +3%).

**Validates: Requirements 7.3, 7.4**

### Property 8: Weakness list cardinality

*For any* TextVariant and CampaignInput, the list of detected weaknesses must contain between 0 and 3 items inclusive.

**Validates: Requirements 7.5**

### Property 9: BannerCard renders all required fields

*For any* BannerVariant, the rendered BannerCard output must include the image background, gradient overlay, headline, subtext, CTA text, engagement score badge, and A/B prediction chip.

**Validates: Requirements 8.2, 8.3**

### Property 10: InsightsPanel renders all required insight and history fields

*For any* InsightData, the rendered InsightsPanel must include the overall score, best platform, psychology triggers, marketing reasoning, A/B results, and weaknesses. *For any* HistoryItem, the rendered history entry must include campaign name, platform, score, creation date, and thumbnail URL.

**Validates: Requirements 9.1, 10.3**

### Property 11: History isolation and ordering

*For any* user with campaign history, the history endpoint must return only campaigns belonging to that user, and the results must be ordered by creation timestamp in descending order.

**Validates: Requirements 10.2**

### Property 12: Unauthenticated requests always rejected

*For any* request to a protected route (/generate or /history) that does not include a valid JWT, the Backend must return a 401 Unauthorized response.

**Validates: Requirements 3.1, 11.3**

### Property 13: Password stored as bcrypt hash

*For any* user created via signup, the stored password field in the DB must match the bcrypt hash format (`$2[aby]$12$...`) and must not equal the plaintext password.

**Validates: Requirements 1.2, 1.3**

### Property 14: Input validation rejects invalid enum values

*For any* generation request where platform, tone, audience, or emotion contains a value outside the defined enum sets, the Backend must return a 422 Unprocessable Entity response with field-level error details.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5, 11.1**

### Property 15: Short password rejection

*For any* signup request where the password length is less than 8 characters, the Auth_Service must return a 422 Unprocessable Entity response.

**Validates: Requirements 1.5**

### Property 16: Prompt injection sanitization

*For any* campaign name containing prompt injection patterns (e.g., "ignore previous instructions", delimiter sequences), the generated image prompt must not contain the injected instruction text verbatim.

**Validates: Requirements 12.3**

---

## Error Handling

### Error Scenario 1: Image Generation API Failure

**Condition**: External image API (Stable Diffusion / OpenAI) returns error or times out  
**Response**: Fall back to deterministic placeholder image URL based on variant + emotion hash  
**Recovery**: Log failure, return placeholder URL, mark `image_source: "placeholder"` in response

### Error Scenario 2: JWT Token Expired

**Condition**: User's access token has expired (default 24h TTL)  
**Response**: API returns `401 Unauthorized` with `{"detail": "Token expired"}`  
**Recovery**: Frontend intercepts 401, clears cookie, redirects to `/login`

### Error Scenario 3: MySQL Connection Failure

**Condition**: Database unreachable during campaign save  
**Response**: Return generated banners to user (don't fail the UX), log DB error  
**Recovery**: Retry insert once; if still failing, return result with `campaign_id: null` and surface warning

### Error Scenario 4: Invalid Campaign Input

**Condition**: Missing required fields or invalid enum values  
**Response**: FastAPI Pydantic validation returns `422 Unprocessable Entity` with field-level errors  
**Recovery**: Frontend displays inline validation errors per field before submission

### Error Scenario 5: Duplicate Email on Signup

**Condition**: Email already exists in `users` table  
**Response**: `409 Conflict` with `{"detail": "Email already registered"}`  
**Recovery**: Frontend shows inline error on email field

---

## Testing Strategy

### Unit Testing Approach

Test each AI pipeline function in isolation with mocked dependencies:
- `build_psychology_context` — verify all tone/audience/emotion combinations produce valid context
- `build_image_prompt` — verify prompt contains required style keywords per variant
- `score_banner` — verify score always in [0, 100], verify CTA strength weighting
- `detect_weaknesses` — verify weak CTA strings are flagged, strong ones pass
- `generate_text` — verify output length constraints are always respected

### Property-Based Testing Approach

**Property Test Library**: `hypothesis` (Python backend), `fast-check` (TypeScript frontend)

Key properties to test:
- For any valid `CampaignInput`, `orchestrate()` always returns exactly 3 banners
- For any `score` in [0, 100], `predict_ab_engagement()` always returns value in [50.0, 99.0]
- For any `campaign_name` string (non-empty, ≤100 chars), `generate_text()` never exceeds field length limits
- For any combination of tone/audience/emotion, `build_psychology_context()` never returns null fields

### Integration Testing Approach

- Auth flow: signup → login → receive JWT → access protected route → verify 401 without token
- Full generation flow: POST /generate with valid JWT → verify DB row created → GET /history returns it
- History pagination: create 10 campaigns → verify GET /history returns correct ordering and count

---

## Performance Considerations

- Image generation is the bottleneck (~2–5s per image). Use `asyncio.gather()` to generate all 3 images in parallel, reducing total wait from ~15s to ~5s.
- MySQL queries on `campaign_history` use composite index `(user_id, created_at DESC)` for fast history retrieval.
- Frontend uses React `Suspense` + skeleton loaders so the UI never blocks on data fetching.
- AI Thinking animation is timed to match expected API response duration (~5–8s), so the UX feels synchronized rather than artificially delayed.
- Image URLs are stored in JSON column — no binary blobs in MySQL. Images served from external CDN or object storage.

---

## Security Considerations

- Passwords hashed with `bcrypt` (cost factor 12) — never stored or logged in plaintext.
- JWT tokens signed with `HS256`, 24h expiry, stored in `httpOnly` cookies (not localStorage) to prevent XSS theft.
- All protected API routes use FastAPI `Depends(get_current_user)` — no route accidentally left unprotected.
- CORS configured to allow only the frontend origin in production.
- Pydantic models validate all API inputs — no raw SQL string interpolation (use SQLAlchemy ORM or parameterized queries).
- Image generation prompts are sanitized to prevent prompt injection that could generate harmful content.
- Rate limiting on `/generate` endpoint (e.g., 10 requests/minute per user) to prevent API cost abuse.

---

## New Feature Components and Interfaces

### Component 7: AIBrainLayer (Frontend)

**Purpose**: Visual representation of the AI's decision-making process — shows which psychology modules fired and their weights as an animated neural network in the InsightsPanel.

**Interface**:
```typescript
interface BrainNode {
  id: string
  label: string           // e.g. "Urgency Trigger", "Color Psychology"
  weight: number          // 0.0–1.0 activation strength
  category: 'trigger' | 'profiling' | 'color' | 'platform'
}

interface BrainEdge {
  from: string            // node id
  to: string              // node id
  strength: number        // 0.0–1.0
}

interface AIBrainData {
  nodes: BrainNode[]
  edges: BrainEdge[]
  activatedModules: string[]   // ids of nodes that fired above threshold (>0.5)
}

interface AIBrainLayerProps {
  brainData: AIBrainData | null
  isAnimating: boolean
}
```

**Backend exposure** — `PsychologyContext` extended:
```python
class BrainNode(BaseModel):
    id: str
    label: str
    weight: float          # 0.0–1.0
    category: Literal["trigger", "profiling", "color", "platform"]

class BrainEdge(BaseModel):
    from_node: str
    to_node: str
    strength: float        # 0.0–1.0

class AIBrainData(BaseModel):
    nodes: list[BrainNode]
    edges: list[BrainEdge]
    activated_modules: list[str]

class PsychologyContext(BaseModel):
    primary_trigger: str
    urgency_level: float
    color_psychology: list[str]
    brain_data: AIBrainData    # NEW — added to existing model
```

**Responsibilities**:
- Render nodes as glowing circles sized by weight, connected by animated edges
- Pulse-animate nodes in `activatedModules` using Framer Motion
- Show tooltip on node hover with label and weight percentage
- Receive `brainData` from `InsightData` and animate on mount

---

### Component 8: ScoreBreakdownPanel (Frontend)

**Purpose**: Replaces/augments the single overall score with an animated breakdown of the four sub-scores.

**Interface**:
```typescript
interface ScoreBreakdown {
  ctaStrength: number        // 0–30
  emotionalAlignment: number // 0–25
  platformFit: number        // 0–25
  audienceResonance: number  // 0–20
  total: number              // 0–100 (sum of above)
}

interface ScoreBreakdownPanelProps {
  breakdown: ScoreBreakdown | null
  animateOnMount: boolean
}
```

**Responsibilities**:
- Render four labeled progress bars, each with its max value and current value
- Animate bars from 0 to their value on mount using Framer Motion spring
- Display numeric value alongside each bar label
- Show total score prominently at the top

---

### Component 9: ThinkingTimeline (Frontend)

**Purpose**: Persistent log of each AI thinking step with timestamp and duration, shown after generation completes.

**Interface**:
```typescript
interface TimelineEntry {
  stepId: string
  label: string
  startedAt: string    // ISO timestamp
  durationMs: number
}

interface ThinkingTimelineProps {
  entries: TimelineEntry[]
  isVisible: boolean
}
```

**Backend model** — stored per campaign:
```python
class TimelineEntry(BaseModel):
    step_id: str
    label: str
    started_at: datetime
    duration_ms: int

# Added to GenerationResult:
class GenerationResult(BaseModel):
    banners: list[BannerVariant]
    insights: InsightData
    campaign_id: int
    timeline: list[TimelineEntry]   # NEW
```

**Responsibilities**:
- Render a vertical timeline list with step label, formatted duration (e.g. "0.8s"), and timestamp
- Animate entries in with stagger on first render
- Persist `timeline` in the `campaign_history.timeline` JSON column

---

### Component 10: BannerPreviewModal (Frontend)

**Purpose**: Full-screen modal opened when a user clicks a banner, showing it at full resolution with zoom, download, share, and per-banner score breakdown.

**Interface**:
```typescript
interface BannerPreviewModalProps {
  banner: BannerVariant | null
  breakdown: ScoreBreakdown | null
  isOpen: boolean
  onClose: () => void
}

// BannerVariant extended with breakdown:
interface BannerVariant {
  // ...existing fields...
  scoreBreakdown: ScoreBreakdown   // NEW — per-banner sub-scores
}
```

**Responsibilities**:
- Render banner image at full resolution inside a centered modal overlay
- Provide zoom in/out controls (scale 1×–3×) via Framer Motion
- Provide download button: triggers `<a download>` with the image URL
- Provide share button: copies a shareable link to clipboard using `navigator.clipboard`
- Display `ScoreBreakdownPanel` and `weaknesses` list alongside the image
- Close on backdrop click or Escape key

---

## New Data Model Changes

### MySQL: campaign_history (additions)

```sql
ALTER TABLE campaign_history
  ADD COLUMN timeline JSON NULL,         -- array of TimelineEntry objects
  ADD COLUMN score_breakdown JSON NULL;  -- ScoreBreakdown per banner (keyed by variant_id)
```

### TypeScript: AppState (additions)

```typescript
interface AppState {
  // ...existing fields...
  previewBanner: BannerVariant | null    // NEW — banner open in preview modal
  thinkingTimeline: TimelineEntry[]      // NEW — timeline entries for current campaign
}
```

### InsightData (addition)

```typescript
interface InsightData {
  // ...existing fields...
  brainData: AIBrainData                 // NEW — neural activation data
  scoreBreakdown: ScoreBreakdown         // NEW — overall breakdown (best banner)
}
```

---

## New Correctness Properties

### Property 17: Brain node weights are normalized

*For any* `AIBrainData` returned by the backend, every `BrainNode.weight` must be a float in [0.0, 1.0], and every `BrainEdge.strength` must be a float in [0.0, 1.0].

**Validates: Requirements 14.2**

### Property 18: Score breakdown sub-scores sum to total

*For any* `ScoreBreakdown`, `ctaStrength + emotionalAlignment + platformFit + audienceResonance` must equal `total`, and each sub-score must be within its defined maximum (CTA ≤ 30, emotional ≤ 25, platform ≤ 25, audience ≤ 20).

**Validates: Requirements 15.1, 15.2**

### Property 19: Timeline entries cover all thinking steps

*For any* completed generation, the returned `timeline` must contain exactly one entry per thinking step defined in `THINKING_STEPS`, and each `durationMs` must be a non-negative integer.

**Validates: Requirements 16.2**

### Property 20: BannerPreviewModal renders all required controls

*For any* `BannerVariant`, the rendered `BannerPreviewModal` must include the full-resolution image, zoom controls, download button, share button, score breakdown panel, and weaknesses list.

**Validates: Requirements 17.2, 17.3, 17.4, 17.5**

---

## Dependencies

**Frontend**:
- `next` ^14 — React framework with App Router
- `tailwindcss` ^3 — utility-first CSS
- `framer-motion` ^11 — animations (thinking steps, banner reveal, hover effects)
- `axios` — HTTP client with interceptors for JWT
- `react-hook-form` + `zod` — form validation
- `@tsparticles/react` — particle background
- `fast-check` — property-based testing

**Backend**:
- `fastapi` — async Python web framework
- `uvicorn` — ASGI server
- `sqlalchemy` + `aiomysql` — async MySQL ORM
- `pydantic` v2 — request/response validation
- `python-jose` — JWT encoding/decoding
- `passlib[bcrypt]` — password hashing
- `httpx` — async HTTP client for image generation APIs
- `hypothesis` — property-based testing
- `pytest-asyncio` — async test runner

**Infrastructure**:
- MySQL 8.0+
- Stable Diffusion API (self-hosted or Replicate) or OpenAI Images API
- Optional: Redis for rate limiting
