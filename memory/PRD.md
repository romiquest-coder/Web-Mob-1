# FoodQuest Mobile App - PRD

## Overview
FoodQuest is a gamified food discovery mobile app built with Expo/React Native, connected to a production-ready FastAPI backend with 31 API endpoints. Features AI-powered food analysis, Netflix-style content discovery, and social food sharing.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, 4-tab bottom nav
- **Backend**: FastAPI with 31 endpoints (auth, feed, AI, social, payments, quests)
- **Database**: MongoDB (local)
- **AI**: Gemini AI for food analysis, smart search, daily quests
- **Payments**: Stripe (subscription model)
- **Media**: Cloudinary for image storage
- **Maps**: Google Places API

## Design System
- **Primary**: #FF6B35 (orange)
- **Accent**: #F4C430 (gold)
- **Background**: #FFF5F0 (warm white)
- **Cards**: rounded-20px, glass effect (bg-black/45)
- **Nav**: Instagram-style 4-tab bottom bar (Feed, FoodCard, Surprise, Profile)
- **Feed**: Netflix horizontal carousels
- **Logo**: Fork icon in orange/gold square + "Food" (dark) + "Quest" (orange) text
- **FoodCard Icon**: Fork/knife in square frame, green (#10B981) when active
- **Profile Icon**: People outline
- **Quest Cards**: Dark (#1A1A2E) with Quest/AI Pick badges, Verify & Repost/Skip/Unsure buttons
- **Hero**: "Cook Like a Chef / at home tonight" with glass filter bar
- **Location Banner**: Orange (#FFF0E6) rounded pill "Set your location for personalized discoveries"

## Phase 1 - Core (COMPLETED)
1. ✅ Auth (login + register with email/password)
2. ✅ Bottom navigation (4 tabs: Feed, FoodCard, Surprise, Profile)
3. ✅ Home feed with Netflix carousels (restaurants, deals, events, foodie posts)
4. ✅ FoodPostCard component
5. ✅ Profile page with stats, posts grid, foodlist, taste/streak tabs
6. ✅ Create FoodCard (camera/gallery → AI analysis → publish)
7. ✅ Surprise Me / AI Search with quick prompts

## Phase 2 - Social (COMPLETED)
1. ✅ Google OAuth (Emergent-managed, redirect flow via auth.emergentagent.com)
2. ✅ DMs (conversations list + real-time chat with send/read)
3. ✅ Follow/Following (discover foodies, follow/unfollow, followers list)
4. ✅ Comments & Reactions (6 food reaction emojis, comment threads on posts)
5. ✅ Stripe Subscription Modal (Basic $10/mo, Pro $20/mo plans with Stripe checkout)
6. ✅ Updated Brand Identity (dark zinc-based theme, custom FoodCard SVG icon, dark bottom nav)

## Phase 3 - Polish (TODO)
- Push notification opt-in
- Offline mode
- App Store submission assets

## API Endpoints Used
- POST /api/auth/login - Email/password login
- POST /api/auth/register - Registration
- GET /api/auth/me - Auth check
- POST /api/auth/logout - Logout
- POST /api/home/feed - Home feed data
- POST /api/home/foodie-feed - Foodie posts
- GET /api/quests/daily - AI daily quests
- GET /api/quests/streak - User streak data
- POST /api/foodcard/analyze-gemini - AI food analysis
- POST /api/foodcard/create - Publish FoodCard
- GET /api/posts/mine - User's posts
- GET /api/social/stats/:userId - Social stats
- GET /api/foodlist - User's foodlist
- GET /api/surprise-me - AI surprise recommendations
- POST /api/smart/search - AI-powered search

## Test Accounts
- Email: test@test.com / Password: test

## Test Reports
- Backend: 14/14 tests passed (100%)
- Frontend: All features working (100%)
- Report: /app/test_reports/iteration_1.json
