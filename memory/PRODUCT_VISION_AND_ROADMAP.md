# FoodQuest — Product Vision & Roadmap
**Version 1.0 | June 2026 | Status: Private Beta**

---

## 1. THE PROBLEM WE'RE SOLVING

Food is the most universal human experience — people eat 3 times a day, spend significant money on it, talk about it constantly, and use it as a primary way to connect socially. Yet the current tool landscape is deeply fragmented:

- **Instagram/TikTok** → great for food content, terrible for food discovery or memory
- **Yelp/Google Maps** → great for finding restaurants, terrible for social connection
- **Uber Eats/DoorDash** → great for ordering, zero social or discovery layer
- **Recipe apps** → isolated from real-world eating and social sharing

No single product owns the full loop: **Discover → Experience → Share → Remember → Get Rewarded.**

FoodQuest owns that loop.

---

## 2. PRODUCT VISION

> **FoodQuest is the world's first AI-native food social network — where every meal becomes a memory, every memory builds your taste identity, and your taste identity unlocks better food experiences.**

In 3 years, FoodQuest is the app people open before, during, and after every meal:
- **Before** → AI tells you where to go based on your Taste DNA
- **During** → You capture the moment with a FoodCard and share it to your network
- **After** → You earn points, complete quests, and level up your Food Legend status

---

## 3. STRATEGIC PILLARS

FoodQuest wins on four interlocking pillars. Each is a moat on its own; together they're nearly impossible to replicate:

### Pillar 1 — AI Food Identity (Taste DNA)
Every interaction teaches the system who you are as an eater. Your flavor profile, cuisine preferences, dietary patterns, and food mood history become a unique fingerprint that drives everything — recommendations, quests, connections, and eventually your public food persona.

### Pillar 2 — Gamification That Drives Real Behavior
Quests, streaks, leaderboards, and points aren't decoration — they're a behavioral loop that turns passive scrolling into active food exploration. A user chasing a 30-day streak will try a new restaurant they'd have otherwise skipped.

### Pillar 3 — Hyper-Local Discovery Engine
The app knows what's good near you *right now* — not based on generic reviews, but on what people in your network and city are actually eating and posting today. This is real-time, social, location-aware discovery that Google Maps can't replicate.

### Pillar 4 — Creator Economy for Foodies
Food creators (home cooks, restaurant reviewers, food bloggers) deserve a platform built for them — not a general-purpose one they've hacked for food. Verified badges, business profiles, promoted posts, and analytics give creators and restaurants a reason to build their audience here rather than on Instagram.

---

## 4. TARGET AUDIENCE

FoodQuest is built for everyone who eats — but we acquire users in layers:

| Layer | Who | Why They Come | What Keeps Them |
|---|---|---|---|
| **Core early adopters** | Food enthusiasts, foodies, 22-35 | AI FoodCard creation is magical; nothing else does this | Taste DNA, quests, community |
| **Content creators** | Food bloggers, TikTokers, Instagrammers | A platform built for food content with native tools | Audience analytics, verified badges, monetization |
| **Restaurant owners** | Independent restaurants, small chains | Customers are already here; business profiles drive foot traffic | Promoted posts, claimed profiles, analytics dashboard |
| **Casual users** | Anyone who eats out and shares on social | Friends are here; food memory is genuinely useful | Streaks, social feed, save-for-later |
| **Mass market** | General social media users | Discovery and surprise features are genuinely better than alternatives | Daily feed quality, For You algorithm |

---

## 5. COMPETITIVE POSITIONING

| | FoodQuest | Instagram | TikTok | Yelp | OpenTable |
|---|---|---|---|---|---|
| Food-specific AI | ✅ Core | ❌ | ❌ | ❌ | ❌ |
| Social graph | ✅ | ✅ | ✅ | ❌ | ❌ |
| Real-time local discovery | ✅ | ❌ | Partial | ✅ | Partial |
| Gamification | ✅ Core | ❌ | ❌ | ❌ | ❌ |
| Creator monetization | ✅ Planned | ✅ | ✅ | ❌ | ❌ |
| Restaurant tools | ✅ | Partial | Partial | ✅ | ✅ |
| Taste identity / memory | ✅ Core | ❌ | ❌ | ❌ | ❌ |
| Cross-platform (web+mobile) | ✅ | ✅ | ✅ | ✅ | ✅ |

**Our wedge:** No competitor has AI + social + gamification + local discovery in one product. We don't need to beat Instagram at video or Yelp at reviews — we need to be the one app that ties all of food together.

---

## 6. CURRENT STATE ASSESSMENT (June 2026)

### What's Working Well
- Backend is 94% complete — 44 route modules, comprehensive feature set
- AI integrations (Gemini Vision, LLM chat, quest generation) are functional
- Social graph (follow/unfollow, discovery, badges) is solid
- Stories, Feed, Gamification, WebSocket real-time — all implemented
- Both web and mobile repos exist and share the same backend/database

### Critical Bugs (Must Fix Before Any Growth)
| Bug | Impact | Location |
|---|---|---|
| Comment field name mismatch (`content` vs `text`) | Comments silently fail for all users | `post-detail.tsx:65` / `comments.py:28` |
| Feed pagination protocol mismatch (offset vs cursor) | Infinite scroll broken — same page repeated | `foodie-feed.tsx` / `posts.py:347` |

> **Audit corrections (June 2026):** Two items initially flagged as bugs were false positives from the static analysis:
> - *Saved Addresses* — Full CRUD exists in `location.py` (lines 186, 197, 230) plus recent-places routes. The mobile frontend simply needs to call these endpoints.
> - *Network Activity* — Handler is complete at lines 678–738 of `foodcard.py`. Gets followed users → fetches reposts → enriches with post data → returns activity feed. No truncation.

### Feature Gaps (P3 Backlog — Not Yet Started)
- Direct Messaging (routes exist in mobile, not wired)
- Push notification opt-in UI
- Communities/Groups
- Polls for meal decisions
- Spaces (live cooking audio)
- Food Challenges
- Restaurant Claiming
- Facebook Login

### Platform Parity Gaps
- Web repo (Switch-to-MobileAgent_FoodQuest-v0.1) and mobile repo (Web-Mob-1) share the same backend but have diverged in features
- Stories, What's Cooking Sidebar, Repost flow, and several feed features exist in web but not mobile (or vice versa)
- No documented sync strategy between repos

---

## 7. PRODUCT ROADMAP

### Guiding Principles for Prioritization
1. **Fix before build** — No new features until the 2 confirmed bugs are resolved
2. **Platform parity always** — Every change lands in both repos simultaneously
3. **Retention before acquisition** — The gamification loop must be airtight before we market
4. **B2B unlocks scale** — Restaurant tools are the monetization engine; consumer growth fills the network

---

### Phase 0 — Stability Sprint (Weeks 1–2)
**Goal:** Fix the critical bugs so the core experience is reliable.

| Task | Repos | Priority |
|---|---|---|
| Fix comment field mismatch (`content` → `text`) | Both | P0 |
| Fix feed pagination (offset → cursor) | Both | P0 |
| Add saved addresses CRUD to `location.py` | Both | P0 |
| Complete network activity handler in `foodcard.py` | Both | P0 |
| Audit and fix the 29 `pass` stubs in backend routes | Both | P0 |
| Push notification opt-in UI (frontend) | Both | P1 |
| Wire DM frontend to existing backend routes | Mobile | P1 |

---

### Phase 1 — Core Loop Polish (Weeks 3–6)
**Goal:** Make the FoodCard → Share → React → Quest loop feel 10/10. This is the daily habit engine.

| Feature | Description | Repos |
|---|---|---|
| **FoodCard v2** | Faster camera → analyze → publish flow; progress indicator; better error states | Both |
| **Quest UX overhaul** | Daily quest notification, streak celebration animation, visual badge unlock screen | Both |
| **Taste DNA dashboard** | First real visualization of a user's flavor profile — shareable card | Both |
| **For You algorithm** | Replace stub with real collaborative filtering based on follows + cuisine preferences | Backend (shared) |
| **Offline mode (basic)** | Cache last feed; queue posts when offline | Mobile |
| **Stories frontend** | Wire mobile frontend to the existing stories backend (create, feed, view, react) | Mobile |
| **Onboarding redesign** | 3-screen cuisine/vibe/location picker on first launch → seeds Taste DNA immediately | Both |

---

### Phase 2 — Social Depth (Weeks 7–12)
**Goal:** Give users reasons to bring their friends and build community.

| Feature | Description | Repos |
|---|---|---|
| **Direct Messaging** | Full DM UI — conversations list, real-time chat, read receipts | Both |
| **Communities** | Diet/cuisine-specific groups (Vegans in NYC, Ramen Lovers, etc.) | Both |
| **Food Challenges** | Weekly challenges ("Try 3 new cuisines this week") with leaderboard | Both |
| **Polls** | "Where should we eat tonight?" polls sharable in DMs or feed | Both |
| **Repost with credit** | Repost UX — quote repost with original creator attribution | Both |
| **Hashtag pages** | Dedicated pages for trending tags with feeds and stats | Both |
| **Share to external** | One-tap share to Instagram Stories, WhatsApp, iMessage with pre-rendered FoodCard image | Both |

---

### Phase 3 — Creator & Business Layer (Weeks 13–20)
**Goal:** Build the monetization engine. This is where B2B revenue starts.

| Feature | Description | Repos |
|---|---|---|
| **Restaurant Claiming** | Let restaurant owners claim their venue profile | Both |
| **Business Dashboard** | Analytics: reach, saves, profile visits, post performance | Web primary |
| **Promoted Posts** | Self-serve ad unit for restaurants — boosted visibility in For You feed | Both |
| **Creator Analytics** | For verified foodies: follower growth, top posts, reach, engagement rate | Both |
| **Subscription gating** | Lock advanced Taste DNA insights, unlimited AI captions, and Business Dashboard behind Pro ($20/mo) | Both |
| **Referral rewards** | Finish referral tracking + reward distribution (routes exist, logic incomplete) | Backend (shared) |
| **Instagram Connect** | Complete the OAuth flow for cross-posting FoodCards to Instagram | Both |

---

### Phase 4 — Scale & Platform (Weeks 21–30)
**Goal:** Prepare for public launch and app store submission.

| Feature | Description | Repos |
|---|---|---|
| **Spaces (live audio)** | Live cooking sessions — host cooks, followers listen and ask questions | Both |
| **Video FoodCards** | First-class video support — 60-sec food videos with AI analysis | Both |
| **App Store submission** | iOS + Android submission assets, metadata, screenshots | Mobile |
| **PWA enhancement** | Installable PWA with offline support for web | Web |
| **Facebook Login** | Unblock Meta redirect URI issue | Both |
| **Notification center** | Full notification history UI, preference controls | Both |
| **Advanced AI** | Personalized restaurant recommendations based on historical FoodCards + current mood | Backend (shared) |

---

## 8. SUCCESS METRICS

### North Star Metric
**Weekly Active Creators** — users who post at least one FoodCard per week. This is the engine: creators drive content, content drives discovery, discovery drives new users.

### Supporting Metrics by Phase

| Phase | Key Metrics |
|---|---|
| Phase 0 (Stability) | 0 critical bugs; comment + feed features functional |
| Phase 1 (Loop Polish) | D7 retention > 30%; Quest completion rate > 40%; Taste DNA profiles generated > 70% of users |
| Phase 2 (Social Depth) | Follows per user > 10; DMs sent per DAU > 1; Communities with 50+ members |
| Phase 3 (Monetization) | Restaurant profiles claimed > 100; MRR > $5K; Conversion rate free → paid > 5% |
| Phase 4 (Scale) | App Store rating > 4.5; MAU > 10K; Video FoodCards > 20% of all posts |

---

## 9. PLATFORM PARITY STRATEGY

Since both repos share the same backend/database, every product change must follow this protocol:

1. **Backend changes** → always in the shared backend (one source of truth)
2. **UI/UX changes** → implemented in both repos in the same sprint, never deferred
3. **Feature flags** → use environment variables to gate incomplete features identically on both platforms
4. **Testing** → any API change must have tests run against both web and mobile frontends before merge

A diverged platform is a support burden and confuses users who switch between web and mobile.

---

## 10. RISKS & MITIGATIONS

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Too many features, nothing feels polished | High (already visible) | High | Phase 0 freeze: no new features until bugs fixed |
| Retention — no daily hook | Medium | High | Quest + streak loop is the hook; must be Phase 1 priority |
| Competing with Instagram for attention | High | Medium | Don't compete — be complementary; "cross-post to Instagram" is a feature not a threat |
| Tech debt from 29 backend stubs | Medium | Medium | Audit and complete stubs in Phase 0 |
| Platform divergence (web vs mobile) | Medium | High | Enforce parity protocol — no solo-platform PRs without paired PR in other repo |
| AI costs scaling with users | Low (now) | High (at scale) | Add caching for AI responses; batch Gemini calls; set rate limits per tier |
| Restaurant B2B sales effort | Medium | Medium | Self-serve claiming flow first; direct sales later once network density exists |

---

## 11. IMMEDIATE NEXT STEPS

Before any roadmap work begins:

1. **Confirm the 4 critical bugs** against the live beta environment
2. **Decide: fix bugs now or continue strategy first?** (Recommendation: fix bugs in parallel with strategy finalization — they're small, well-defined changes)
3. **Document the web repo** (Switch-to-MobileAgent_FoodQuest-v0.1) with the same level of detail as this mobile audit
4. **Establish a branching strategy** for keeping both repos in sync (shared feature branch naming, linked PRs)

---

*Document owner: Product / Engineering lead*
*Next review: After Phase 0 completion*
