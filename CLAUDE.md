# FoodQuest — Claude Code Project Context

> Read this file before making any changes to this project.
> It applies to both the web repo and mobile repo.

---

## 1. WHAT IS FOODQUEST

**FoodQuest** is a gamified food discovery social network — the full loop that no other app owns:
**Discover → Experience → Share → Remember → Get Rewarded.**

Users photograph their food, AI identifies the dish and builds a "FoodCard", they share it to their network, earn points, complete daily quests, and build a personalised Taste DNA profile over time.

**Target users:** Food lovers aged 20–40, Sydney-centric, Australian market. People who eat out regularly, follow food culture, and want something more purposeful than posting to Instagram.

**Problem it solves:**
- Instagram is great for food content but useless for food memory or discovery
- Yelp/Google Maps finds restaurants but has no social layer
- No single app owns the full experience from discovery to social sharing to habit formation

**Live URL:** https://foodquest.world

---

## 2. REPOSITORIES

| Repo | Purpose | GitHub |
|---|---|---|
| `romiquest-coder/Switch-to-MobileAgent_FoodQuest-v0.1` | Web stack (full web frontend + shared backend) | Web repo |
| `romiquest-coder/Web-Mob-1` | Mobile app — Android + iOS via Expo | This repo |

**Critical:** Both repos connect to the **same production MongoDB database** and the **same FastAPI backend**. Any change to the backend, database schema, or API contracts affects both apps simultaneously. Never make a backend change without considering both frontends.

---

## 3. TECH STACK

### Frontend — Mobile (this repo)
- **Framework:** Expo ~54.0.35 + Expo Router ~6.0.24 (file-based routing)
- **Language:** TypeScript ~5.9.3
- **UI Runtime:** React Native 0.81.5, React 19.1.0
- **Navigation:** Bottom tabs (4 tabs: Feed, FoodCard, Surprise, Profile) + Stack for sub-screens
- **Icons:** Lucide React Native + custom SVG components
- **Animations:** react-native-reanimated ~4.1.1
- **Gradients:** expo-linear-gradient
- **Image picker:** expo-image-picker
- **Auth:** expo-web-browser (Google OAuth redirect flow)
- **Persistence:** @react-native-async-storage/async-storage (auth token + theme)
- **Build tool:** Metro bundler, Babel, Yarn 1.22
- **Package manager:** Yarn

### Backend (shared — lives in web repo, consumed by both)
- **Framework:** FastAPI 0.110.1 + uvicorn 0.25.0
- **Language:** Python 3.11
- **Database:** MongoDB via Motor 3.3.1 (async driver)
- **Auth:** JWT (PyJWT + python-jose), bcrypt 4.1.3
- **ORM/Validation:** Pydantic v2
- **Caching:** TTLCache (L1 in-process) + optional Redis (L2, graceful fallback)
- **File storage:** Cloudinary (primary), AWS S3/boto3 (fallback)
- **Real-time:** WebSockets (custom room-based manager via `websocket_manager.py`)
- **Push notifications:** pywebpush 2.3.0 (VAPID web push)
- **Package manager:** pip, requirements.txt

### Database
- **Provider:** MongoDB Atlas (production)
- **Connection:** `MONGO_URL` environment variable (Motor async client)
- **DB name:** `DB_NAME` environment variable
- **Access pattern:** Schema-less documents; indexes created on startup in `server.py`

---

## 4. FOLDER STRUCTURE

### Mobile repo (`Web-Mob-1/`)
```
backend/                    ← FastAPI server (44 route modules)
│   server.py               ← App factory, all routers mounted, DB + index setup
│   cache.py                ← L1 TTLCache + optional Redis L2
│   cloud_storage.py        ← Cloudinary + S3 upload wrappers
│   requirements.txt
│   routes/                 ← One file per feature domain
│   services/
│       gemini_vision.py    ← Gemini Vision multimodal image analysis
│       google_places.py    ← Google Places API wrapper
│       websocket_manager.py ← Room-based WebSocket connection manager

frontend/
│   app/                    ← Expo Router pages (file = route)
│   │   _layout.tsx         ← Root layout: Auth + Theme + Prefetch providers
│   │   auth.tsx            ← Login / Register screen
│   │   (tabs)/             ← Bottom nav: Feed, FoodCard, Surprise, Profile
│   │   post-detail.tsx     ← Post + reactions + comments
│   │   foodie-feed.tsx     ← 4-tab social feed (Feed/Following/For You/Trending)
│   │   dm.tsx              ← Direct messages
│   │   public-profile.tsx  ← Other users' profiles
│   │   quests.tsx          ← Daily quests + streaks
│   │   ai-chat.tsx         ← AI food concierge
│   │   communities.tsx     ← Community groups
│   │   taste-dna.tsx       ← Taste profile visualisation
│   │   [+ 8 more screens]
│   src/
│       components/
│           cards/          ← FoodPostCard, RecommendationCard, EventCard, QuestCard
│           ui/             ← Button, Badge, Avatar, EmptyState, Skeleton, IconButton
│           layout/
│           EngagementBar   ← Like / save / share / repost actions
│           AIChatPanel     ← Embedded AI chat
│       contexts/
│           AuthContext.tsx ← Auth state + AsyncStorage persistence
│           ThemeContext.tsx ← Light/dark theme + persistence
│           PrefetchContext.tsx ← In-memory prefetch cache
│       constants/
│           theme.ts        ← Full design system: C (colours), T (type), S (spacing), R (radius)
│       utils/
│           api.ts          ← apiFetch() — injects Authorization header automatically

memory/                     ← Persistent project docs (not gitignored)
│   PRD.md                  ← Original product requirements
│   PRODUCT_VISION_AND_ROADMAP.md ← Strategic roadmap (June 2026)

CLAUDE.md                   ← This file
TASKS.md                    ← Current task tracking (update after every feature)
```

---

## 5. CONNECTED SERVICES

| Service | Purpose | Env Var(s) | Status |
|---|---|---|---|
| **MongoDB Atlas** | Primary database | `MONGO_URL`, `DB_NAME` | ✅ Active |
| **Emergent LLM / Gemini** | Food image analysis (FoodCard), quests, AI chat, captions, weekly reports | `EMERGENT_LLM_KEY` | ✅ Active — via `emergentintegrations` private package |
| **Google Gemini Vision** | Multimodal food photo analysis | `EMERGENT_LLM_KEY` | ✅ Active — wrapped in `services/gemini_vision.py` |
| **Anthropic Claude API** | Content generation, Instagram post generator, AI features | `ANTHROPIC_API_KEY` | 🔧 Planned — use `claude-sonnet-4-6` or latest model |
| **Google Places (New)** | Venue autocomplete, restaurant details | `GOOGLE_PLACES_KEY` | ✅ Active — optional, app degrades gracefully |
| **Spoonacular** | Recipe search | `SPOONACULAR_API_KEY` | ✅ Active — recipes feature |
| **Cloudinary** | Image + video storage (primary) | `CLOUDINARY_URL` or `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | ✅ Active |
| **AWS S3** | Media storage (fallback) | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET` | ✅ Fallback |
| **Emergent Auth** | Google OAuth proxy | Hardcoded to `auth.emergentagent.com` — see note below | ✅ Active |
| **Stripe** | Subscription payments (Basic $10/mo, Pro $20/mo) | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | ✅ Active |
| **Instagram Graph API** | OAuth + cross-posting FoodCards | `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | 🔧 Partial — token storage done, cross-post incomplete |
| **VAPID / Web Push** | Push notifications | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CLAIMS_EMAIL` | ✅ Active |
| **Redis** | Optional L2 cache | `REDIS_URL` | Optional — silent fallback to in-process cache |

**⚠️ Auth note:** `loginWithGoogle` in `AuthContext.tsx` has an explicit comment:
> `REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH`
Never modify the Google OAuth redirect logic without understanding the Emergent Auth proxy flow.

---

## 6. CODING CONVENTIONS

### Backend (Python / FastAPI)
- **One file per domain** in `routes/` — `posts.py`, `comments.py`, `social.py`, etc.
- **Router prefix declared in `server.py`**, not in the route file itself (exception: some older files set their own prefix)
- **Pydantic models defined at the top of each route file** — `class SomeIn(BaseModel): ...`
- **Auth via helper:** `user = await get_user_from_request(request)` — always call this first in protected routes; it raises 401 automatically
- **DB access:** `db = request.app.state.db` — always retrieved from app state, never imported globally
- **IDs:** Always generated as `f"prefix_{uuid.uuid4().hex[:12]}"` — e.g. `cmt_abc123def456`, `sp_abc1234567`
- **Timestamps:** Always `datetime.now(timezone.utc).isoformat()` — ISO 8601 strings in MongoDB, not datetime objects
- **MongoDB queries:** Always exclude `_id` with `{"_id": 0}` projection
- **Error pattern:** `raise HTTPException(status_code=404, detail="Not found")` — no custom exception classes
- **Notifications:** Call `create_notification()` from `routes/notifications.py` — don't write direct DB inserts
- **No bare `pass` stubs** — if a route is not implemented, don't leave `pass`; raise `HTTPException(501)`

### Frontend (TypeScript / React Native)
- **API calls:** Always use `apiFetch()` from `src/utils/api.ts` — never raw `fetch()` — it injects the auth token automatically
- **Theme:** Always use `const { colors, isDark } = useTheme()` — never hardcode colours
- **Design tokens:** Import from `src/constants/theme.ts` — use `C.primary`, `S.md`, `T.bold`, `R.lg`, not magic numbers
- **Screens are in `app/`**, shared components in `src/components/`
- **Context:** Auth via `useAuth()`, theme via `useTheme()`, prefetch cache via `usePrefetch()`
- **Loading pattern:** `const [loading, setLoading] = useState(true)` → show `<SkeletonList />` while loading
- **Empty state:** Use `<EmptyState icon="..." title="..." subtitle="..." />` component — don't inline empty states
- **File naming:** `kebab-case.tsx` for screens, `PascalCase.tsx` for components
- **No inline styles for colours/spacing** — use StyleSheet.create + theme tokens
- **Backward compat aliases exist** in `theme.ts`: `COLORS`, `SPACING`, `RADIUS`, `FONT` — use the new `C`, `S`, `T`, `R` aliases in new code

### Both repos
- **Environment variables only** — never hardcode API keys, URLs, or secrets
- **`API_URL`** for the backend URL comes from `EXPO_PUBLIC_BACKEND_URL` env var (mobile) — default points to preview environment
- **Cursor-based pagination** for feeds: backend returns `next_cursor` (ISO timestamp) + `has_more` bool — pass `cursor=` param, not `offset=`
- **Comment field name is `text`** — not `content` (historical bug; `text` is correct everywhere)

---

## 7. BRAND & TONE

**Identity:** FoodQuest — the word is one unit. Not "Food Quest".

**Market:** Australia — Sydney-centric launch, then Melbourne, Brisbane. Write copy in Australian English (e.g. "favourite" not "favorite").

**Audience:** Food lovers 20–40. Young professionals, food bloggers, brunch enthusiasts, restaurant-hoppers. Not professional chefs or critics — everyday people who genuinely love eating.

**Tone:** Fun, warm, authentic, a bit cheeky. Never corporate, never bland. The app should feel like a food-obsessed friend, not a product.

- ✅ "What are you eating tonight? Let's find something amazing."
- ✅ "Your streak is on fire 🔥 — don't break it now."
- ❌ "Discover culinary experiences tailored to your preferences."
- ❌ "Leverage AI-powered insights to optimise your food journey."

**Design language:**
- Primary: `#FF6B35` (orange) — energetic, food-forward
- Accent: `#F4C430` (gold) — reward, premium, warmth
- Dark mode first, light mode fully supported
- Card radius: 16px. Buttons: pill-shaped (radius 9999)
- Shadows: brand shadow uses `#FF6B35` glow
- Glass morphism for overlays: `rgba(0,0,0,0.45)` background

**Logo:** Fork icon in orange/gold square + "Food" (dark text) + "Quest" (orange text). Never separate the two words.

---

## 8. BUILD RULES

1. **Never push directly to `main`.** Always push to a preview/feature branch first. Use `fix/`, `feat/`, or `chore/` prefixes (e.g. `feat/instagram-post-generator`).

2. **Database schema changes affect both repos.** If you add a new MongoDB collection, new index, or change a document shape — document it in `TASKS.md` and verify it doesn't break the web repo before merging.

3. **New API endpoints must work for both web and mobile.** Test response shapes against both consumers. If a web-only or mobile-only endpoint is intentional, comment it clearly in the route file.

4. **Environment variables only — no hardcoded secrets.** API keys, URLs, tokens all go in `.env` (never committed). Use `os.environ.get('KEY', '')` in Python, `process.env.EXPO_PUBLIC_*` in mobile.

5. **After every feature, update `TASKS.md`.** Mark completed items, add new ones. This file is the source of truth for current state.

6. **Platform parity.** Any UI/UX feature built for one platform should be built for both in the same sprint. Don't let the repos diverge.

7. **No bare `pass` stubs in backend routes.** If a handler isn't implemented, raise `HTTPException(status_code=501, detail="Not implemented")` so it fails loudly.

8. **Always use `apiFetch()` in mobile — never raw `fetch()`.** The wrapper injects the auth token; skipping it causes silent auth failures.

9. **Cursor pagination, not offset.** The feed backend uses `created_at` cursor pagination. Any new list endpoint should follow the same pattern: accept `cursor: Optional[str]`, return `next_cursor` + `has_more`.

10. **Test credentials:** `test@test.com` / `test` against the preview backend.

---

## 9. CURRENT PRIORITIES

Listed in order. Do not start a lower-priority item until the higher one is complete or explicitly deprioritised.

### P0 — Phase 0 Bug Fixes (branch: `fix/phase-0-bugs-and-wiring`)
Two confirmed bugs + two wiring gaps to resolve before any new features:
1. **Comment field mismatch** — `post-detail.tsx:65` sends `{ content }`, backend expects `{ text }` → fix frontend
2. **Feed pagination** — `foodie-feed.tsx` sends `offset=N`, backend expects cursor (`created_at`) → fix frontend
3. **Wire saved addresses** — `GET/POST/DELETE /api/location/saved-places` exists in backend; mobile has no screen calling it
4. **Wire network activity** — `GET /api/foodcard/network/activity` exists; mobile has no component calling it

### P1 — Instagram Post Generator
New feature: after creating a FoodCard, offer one-tap generation of a ready-to-share Instagram caption + hashtag set. Use the **Anthropic Claude API** for generation (model: `claude-sonnet-4-6`). The feature should:
- Accept the FoodCard data (dish name, cuisine, venue, vibe) as input
- Return a caption (2–3 sentences, Australian tone) + 15–20 relevant hashtags
- Be available as a button in the FoodCard creation flow (both web and mobile)
- Backend endpoint: `POST /api/posts/generate-instagram-caption`

### P2 — Dual Repo Sync
Audit which features exist in web repo but not mobile (and vice versa), then bring both to parity. Known gaps:
- Stories frontend (backend complete, mobile not wired)
- What's Cooking sidebar (web only)
- Repost flow differences between platforms

### P3 — AI Agent Ecosystem Setup
Configure Claude Code project context (this file), set up `TASKS.md` discipline, and establish the workflow for AI-assisted development across both repos. Foundation for all future AI-assisted feature work.

---

## 10. KEY FILES QUICK REFERENCE

| File | What it does |
|---|---|
| `backend/server.py` | Mounts all 44 routers, creates MongoDB indexes on startup |
| `backend/routes/posts.py` | Feed, create, like, save, share, repost, trending, highlight-of-day |
| `backend/routes/foodcard.py` | Gemini Vision analysis, FoodCard creation, reposts, network activity |
| `backend/routes/auth.py` | Register, login, Google OAuth session exchange, /me, logout |
| `backend/routes/social.py` | Follow, unfollow, discover friends (Jaccard), verification badges |
| `backend/routes/comments.py` | Add (field: `text`), get, replies, like, delete |
| `backend/services/gemini_vision.py` | Gemini multimodal image analysis service |
| `frontend/src/contexts/AuthContext.tsx` | Auth state, login, register, Google OAuth, AsyncStorage persistence |
| `frontend/src/constants/theme.ts` | Full design system — import `C`, `S`, `T`, `R` from here |
| `frontend/src/utils/api.ts` | `apiFetch()` — always use this for API calls |
| `memory/PRODUCT_VISION_AND_ROADMAP.md` | Strategic roadmap + phase plan |
| `TASKS.md` | Current task tracking — update after every feature |
