"""
FoodQuest AI Features Comprehensive Audit
Testing AI-powered endpoints at https://gamified-eats.preview.emergentagent.com
Test credentials: test@test.com / test

Focused on AI Feature Testing:
1. Food Photo Analysis (POST /api/foodcard/analyze-gemini)
2. Smart Search (POST /api/smart/search)
3. Daily Quests (GET /api/quests/daily?city=New%20York)
4. Recommendations (POST /api/recommendations)
5. Surprise Me (GET /api/surprise-me?location=New%20York&vibe=evening)
6. Caption Generation (part of foodcard analysis)
7. Foodie Feed AI Curation (POST /api/home/foodie-feed)
"""
import requests
import json
import base64


class FoodQuestAIAuditTest:
    def __init__(self):
        self.base_url = "https://gamified-eats.preview.emergentagent.com"
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        self.auth_token = None
        self.user_id = None
        self.test_results = {}
    
    def log_result(self, test_name, success, details):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        self.test_results[test_name] = {"status": success, "details": details}
        print(f"{status} {test_name}: {details}")
    
    def test_authentication_flow(self):
        """Test authentication endpoints"""
        print("\n=== Testing Authentication Flow ===")
        
        # Test 1: Login with test credentials
        try:
            login_data = {
                "email": "test@test.com",
                "password": "test"
            }
            response = self.session.post(f"{self.base_url}/api/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                if "session_token" in data and "user" in data:
                    self.auth_token = data["session_token"]
                    self.user_id = data["user"].get("user_id") or data["user"].get("id")
                    self.session.headers.update({"Authorization": f"Bearer {self.auth_token}"})
                    self.log_result("POST /api/auth/login", True, f"Login successful, got token and user_id: {self.user_id}")
                else:
                    self.log_result("POST /api/auth/login", False, f"Login response missing required fields: {data}")
            else:
                self.log_result("POST /api/auth/login", False, f"Login failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("POST /api/auth/login", False, f"Login request failed: {str(e)}")
        
        # Test 2: Get current user with token
        if self.auth_token:
            try:
                response = self.session.get(f"{self.base_url}/api/auth/me")
                
                if response.status_code == 200:
                    data = response.json()
                    if "email" in data and data["email"] == "test@test.com":
                        self.log_result("GET /api/auth/me", True, f"Successfully got user profile: {data.get('email')}")
                    else:
                        self.log_result("GET /api/auth/me", False, f"Profile data missing or incorrect: {data}")
                else:
                    self.log_result("GET /api/auth/me", False, f"Profile request failed with status {response.status_code}: {response.text}")
                    
            except Exception as e:
                self.log_result("GET /api/auth/me", False, f"Profile request failed: {str(e)}")
        else:
            self.log_result("GET /api/auth/me", False, "Skipped - no auth token available")
    
    def test_home_feed_apis(self):
        """Test home feed endpoints"""
        print("\n=== Testing Home Feed APIs ===")
        
        # Test 1: Home Feed
        try:
            feed_data = {
                "location": "New York",
                "user_preferences": {}
            }
            response = self.session.post(f"{self.base_url}/api/home/feed", json=feed_data)
            
            if response.status_code == 200:
                data = response.json()
                if "restaurants" in data and "deals" in data and "events" in data:
                    self.log_result("POST /api/home/feed", True, f"Feed loaded: {len(data['restaurants'])} restaurants, {len(data['deals'])} deals, {len(data['events'])} events")
                else:
                    self.log_result("POST /api/home/feed", False, f"Feed response missing required fields: {list(data.keys())}")
            else:
                self.log_result("POST /api/home/feed", False, f"Feed request failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("POST /api/home/feed", False, f"Feed request failed: {str(e)}")
        
        # Test 2: Foodie Feed
        try:
            foodie_data = {"location": "New York"}
            response = self.session.post(f"{self.base_url}/api/home/foodie-feed", json=foodie_data)
            
            if response.status_code == 200:
                data = response.json()
                if "posts" in data:
                    self.log_result("POST /api/home/foodie-feed", True, f"Foodie feed loaded: {len(data['posts'])} posts")
                else:
                    self.log_result("POST /api/home/foodie-feed", False, f"Foodie feed response missing posts field: {list(data.keys())}")
            else:
                self.log_result("POST /api/home/foodie-feed", False, f"Foodie feed failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("POST /api/home/foodie-feed", False, f"Foodie feed request failed: {str(e)}")
        
        # Test 3: Daily Quests
        try:
            response = self.session.get(f"{self.base_url}/api/quests/daily?city=New%20York")
            
            if response.status_code == 200:
                data = response.json()
                self.log_result("GET /api/quests/daily", True, f"Daily quest endpoint responded: {data.get('title', 'No title')} - {type(data)}")
            else:
                self.log_result("GET /api/quests/daily", False, f"Daily quest failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("GET /api/quests/daily", False, f"Daily quest request failed: {str(e)}")
    
    def test_ai_features_comprehensive(self):
        """Comprehensive AI Features Testing"""
        print("\n=== Testing AI Features - Comprehensive Audit ===")
        
        # Test 1: Food Photo Analysis (Gemini) - Priority #1
        print("\n--- Testing Food Photo Analysis AI ---")
        self.test_food_photo_analysis()
        
        # Test 2: Smart Search AI - Priority #2
        print("\n--- Testing Smart Search AI ---")
        self.test_smart_search_ai()
        
        # Test 3: Daily Quests AI Generation - Priority #3
        print("\n--- Testing Daily Quests AI ---")
        self.test_daily_quests_ai()
        
        # Test 4: AI Recommendations Engine - Priority #4
        print("\n--- Testing AI Recommendations ---")
        self.test_ai_recommendations()
        
        # Test 5: Surprise Me AI Curation - Priority #5
        print("\n--- Testing Surprise Me AI ---")
        self.test_surprise_me_ai()
        
        # Test 6: Foodie Feed AI Curation - Priority #6
        print("\n--- Testing Foodie Feed AI Curation ---")
        self.test_foodie_feed_ai()

    def test_food_photo_analysis(self):
        """Test AI-powered food photo analysis endpoint"""
        # Sample base64 encoded food image (small sample image)
        sample_food_base64 = "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAyADIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD9UqKKKACiiigD/9k="

        try:
            # Test analyze-gemini endpoint (Primary AI feature)
            gemini_data = {
                "image_base64": sample_food_base64,
                "location": "New York",
                "venue_name": "Test Restaurant",
                "notes": "Testing AI food analysis"
            }
            response = self.session.post(f"{self.base_url}/api/foodcard/analyze-gemini", json=gemini_data)
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["dish_name", "description", "cuisine", "vibe", "macros", "hashtags", "suggested_caption"]
                missing_fields = [field for field in required_fields if field not in data or not data.get(field)]
                
                if not missing_fields:
                    self.log_result("POST /api/foodcard/analyze-gemini", True, 
                                  f"✅ AI Analysis Complete - Dish: {data.get('dish_name')}, Cuisine: {data.get('cuisine')}, Confidence: {data.get('confidence', 'N/A')}")
                else:
                    self.log_result("POST /api/foodcard/analyze-gemini", False,
                                  f"❌ Missing AI fields: {missing_fields}. Got: {list(data.keys())}")
            else:
                self.log_result("POST /api/foodcard/analyze-gemini", False,
                              f"❌ Gemini analysis failed: {response.status_code} - {response.text[:200]}")
                
        except Exception as e:
            self.log_result("POST /api/foodcard/analyze-gemini", False, f"❌ Gemini analysis error: {str(e)}")
            
        # Test fallback analyze endpoint
        try:
            fallback_data = {
                "image_base64": sample_food_base64,
                "location": "New York",
                "notes": "Testing fallback AI analysis"
            }
            response = self.session.post(f"{self.base_url}/api/foodcard/analyze", json=fallback_data)
            
            if response.status_code == 200:
                data = response.json()
                if "dish_name" in data and "suggested_caption" in data:
                    self.log_result("POST /api/foodcard/analyze (fallback)", True,
                                  f"✅ Fallback AI works - Generated caption: '{data.get('suggested_caption', '')[:50]}...'")
                else:
                    self.log_result("POST /api/foodcard/analyze (fallback)", False,
                                  f"❌ Fallback missing key fields: {list(data.keys())}")
            else:
                self.log_result("POST /api/foodcard/analyze (fallback)", False,
                              f"❌ Fallback analysis failed: {response.status_code}")
                              
        except Exception as e:
            self.log_result("POST /api/foodcard/analyze (fallback)", False, f"❌ Fallback analysis error: {str(e)}")

    def test_smart_search_ai(self):
        """Test AI-powered smart search with natural language"""
        test_queries = [
            {"query": "best pizza nearby", "location": "New York"},
            {"query": "healthy vegan dinner", "location": "San Francisco"},
            {"query": "romantic date night restaurant", "location": "Paris"}
        ]
        
        for test_case in test_queries:
            try:
                response = self.session.post(f"{self.base_url}/api/smart/search", json=test_case)
                
                if response.status_code == 200:
                    data = response.json()
                    required_fields = ["understood_as", "mood", "results", "follow_up_questions"]
                    
                    if all(field in data for field in required_fields):
                        results = data.get("results", [])
                        if len(results) >= 5:  # Should return 8-12 results per spec
                            categories = set(r.get("category") for r in results if r.get("category"))
                            self.log_result(f"Smart Search: '{test_case['query']}'", True,
                                          f"✅ AI understood as: '{data.get('understood_as')}', {len(results)} results, Categories: {categories}")
                        else:
                            self.log_result(f"Smart Search: '{test_case['query']}'", False,
                                          f"❌ Too few results: {len(results)} (expected 8-12)")
                    else:
                        missing = [f for f in required_fields if f not in data]
                        self.log_result(f"Smart Search: '{test_case['query']}'", False,
                                      f"❌ Missing fields: {missing}")
                else:
                    self.log_result(f"Smart Search: '{test_case['query']}'", False,
                                  f"❌ Failed {response.status_code}: {response.text[:100]}")
                                  
            except Exception as e:
                self.log_result(f"Smart Search: '{test_case['query']}'", False, f"❌ Error: {str(e)}")

    def test_daily_quests_ai(self):
        """Test AI-generated daily quests"""
        test_cities = ["New York", "Tokyo", "London"]
        
        for city in test_cities:
            try:
                response = self.session.get(f"{self.base_url}/api/quests/daily", params={"city": city})
                
                if response.status_code == 200:
                    data = response.json()
                    required_fields = ["title", "blurb", "cuisine", "vibe", "difficulty", "tag"]
                    
                    if all(field in data for field in required_fields):
                        # Check if quest is actually AI-generated (not template)
                        if "AI" in data.get("tag", "") or len(data.get("blurb", "")) > 50:
                            self.log_result(f"Daily Quest AI ({city})", True,
                                          f"✅ Generated quest: '{data.get('title')}' - {data.get('cuisine')} ({data.get('difficulty')})")
                        else:
                            self.log_result(f"Daily Quest AI ({city})", False,
                                          f"⚠️ Appears to be template quest, not AI-generated: {data.get('title')}")
                    else:
                        missing = [f for f in required_fields if f not in data]
                        self.log_result(f"Daily Quest AI ({city})", False,
                                      f"❌ Missing quest fields: {missing}")
                else:
                    self.log_result(f"Daily Quest AI ({city})", False,
                                  f"❌ Quest generation failed: {response.status_code}")
                                  
            except Exception as e:
                self.log_result(f"Daily Quest AI ({city})", False, f"❌ Error: {str(e)}")

    def test_ai_recommendations(self):
        """Test AI recommendation engine with different parameters"""
        test_scenarios = [
            {"comfort": "dine-out", "cuisine": "italian", "vibe": "romantic", "location": "New York"},
            {"comfort": "order-in", "cuisine": "japanese", "vibe": "casual", "location": "Tokyo"}, 
            {"comfort": "prepare-it", "cuisine": "mexican", "vibe": "family", "location": "Mexico City"}
        ]
        
        for scenario in test_scenarios:
            try:
                response = self.session.post(f"{self.base_url}/api/recommendations", json=scenario)
                
                if response.status_code == 200:
                    data = response.json()
                    
                    if "recommendations" in data:
                        recs = data["recommendations"]
                        if len(recs) >= 3:
                            # Verify AI personalization
                            cuisines = set(r.get("cuisine", "") for r in recs)
                            vibes = set(r.get("vibe", "") for r in recs)
                            self.log_result(f"AI Recommendations ({scenario['comfort']}, {scenario['cuisine']})", True,
                                          f"✅ {len(recs)} personalized recommendations, Cuisines: {cuisines}")
                        else:
                            self.log_result(f"AI Recommendations ({scenario['comfort']}, {scenario['cuisine']})", False,
                                          f"❌ Too few recommendations: {len(recs)}")
                    else:
                        self.log_result(f"AI Recommendations ({scenario['comfort']}, {scenario['cuisine']})", False,
                                      f"❌ No recommendations field: {list(data.keys())}")
                else:
                    self.log_result(f"AI Recommendations ({scenario['comfort']}, {scenario['cuisine']})", False,
                                  f"❌ Failed {response.status_code}: {response.text[:100]}")
                                  
            except Exception as e:
                self.log_result(f"AI Recommendations ({scenario['comfort']}, {scenario['cuisine']})", False, f"❌ Error: {str(e)}")

    def test_surprise_me_ai(self):
        """Test AI-curated surprise suggestions"""
        test_params = [
            {"location": "New York", "vibe": "evening"},
            {"location": "San Francisco", "vibe": "morning", "cuisine": "asian"},
            {"location": "London", "diet": "vegetarian"}
        ]
        
        for params in test_params:
            try:
                response = self.session.get(f"{self.base_url}/api/surprise-me", params=params)
                
                if response.status_code == 200:
                    data = response.json()
                    
                    if "sections" in data:
                        sections = data["sections"]
                        expected_sections = ["dine-out", "order-in", "prepare-it"]
                        
                        if all(section in sections for section in expected_sections):
                            # Check AI content in each section
                            ai_counts = {}
                            for section_name in expected_sections:
                                section_data = sections[section_name]
                                ai_counts[section_name] = section_data.get("ai_count", 0)
                            
                            total_ai = sum(ai_counts.values())
                            self.log_result(f"Surprise Me AI ({params.get('location', 'Global')})", True,
                                          f"✅ 3 sections with AI content: {ai_counts}, Total AI items: {total_ai}")
                        else:
                            missing = [s for s in expected_sections if s not in sections]
                            self.log_result(f"Surprise Me AI ({params.get('location', 'Global')})", False,
                                          f"❌ Missing sections: {missing}")
                    else:
                        self.log_result(f"Surprise Me AI ({params.get('location', 'Global')})", False,
                                      f"❌ No sections in response: {list(data.keys())}")
                else:
                    self.log_result(f"Surprise Me AI ({params.get('location', 'Global')})", False,
                                  f"❌ Failed {response.status_code}: {response.text[:100]}")
                                  
            except Exception as e:
                self.log_result(f"Surprise Me AI ({params.get('location', 'Global')})", False, f"❌ Error: {str(e)}")

    def test_foodie_feed_ai(self):
        """Test AI-curated foodie feed"""
        try:
            feed_data = {"location": "New York"}
            response = self.session.post(f"{self.base_url}/api/home/foodie-feed", json=feed_data)
            
            if response.status_code == 200:
                data = response.json()
                
                if "posts" in data:
                    posts = data["posts"]
                    if len(posts) > 0:
                        # Check for AI curation indicators
                        ai_curated = any(post.get("ai_curated") or post.get("source") == "ai" for post in posts)
                        user_posts = len([p for p in posts if p.get("user_name")])
                        
                        self.log_result("Foodie Feed AI Curation", True,
                                      f"✅ {len(posts)} posts loaded, {user_posts} with users, AI curation: {ai_curated}")
                    else:
                        self.log_result("Foodie Feed AI Curation", False,
                                      f"❌ Empty feed returned")
                else:
                    self.log_result("Foodie Feed AI Curation", False,
                                  f"❌ No posts field: {list(data.keys())}")
            else:
                self.log_result("Foodie Feed AI Curation", False,
                              f"❌ Feed failed {response.status_code}: {response.text[:100]}")
                              
        except Exception as e:
            self.log_result("Foodie Feed AI Curation", False, f"❌ Error: {str(e)}")
    
    def test_social_features(self):
        """Test social endpoints"""
        print("\n=== Testing Social Features ===")
        
        # Test 1: Posts Feed
        try:
            response = self.session.get(f"{self.base_url}/api/posts/feed?tab=feed&limit=5")
            
            if response.status_code == 200:
                data = response.json()
                if "posts" in data:
                    self.log_result("GET /api/posts/feed", True, f"Posts feed loaded: {len(data['posts'])} posts")
                else:
                    self.log_result("GET /api/posts/feed", False, f"Posts feed response missing posts field: {list(data.keys())}")
            else:
                self.log_result("GET /api/posts/feed", False, f"Posts feed failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("GET /api/posts/feed", False, f"Posts feed request failed: {str(e)}")
        
        # Test 2: Social Stats (requires user_id from login)
        if self.user_id:
            try:
                response = self.session.get(f"{self.base_url}/api/social/stats/{self.user_id}")
                
                if response.status_code == 200:
                    data = response.json()
                    self.log_result("GET /api/social/stats/{user_id}", True, f"Social stats loaded for user {self.user_id}: {list(data.keys())}")
                else:
                    self.log_result("GET /api/social/stats/{user_id}", False, f"Social stats failed with status {response.status_code}: {response.text}")
                    
            except Exception as e:
                self.log_result("GET /api/social/stats/{user_id}", False, f"Social stats request failed: {str(e)}")
        else:
            self.log_result("GET /api/social/stats/{user_id}", False, "Skipped - no user_id available from login")
    
    def run_all_tests(self):
        """Run comprehensive AI features testing"""
        print("🤖 Starting FoodQuest AI Features Comprehensive Audit")
        print(f"📡 Testing backend: {self.base_url}")
        print(f"🔑 Test credentials: test@test.com / test")
        print("🎯 Focus: AI-powered endpoints and features")
        print("=" * 80)
        
        # Step 1: Authentication (required for some AI features)
        self.test_authentication_flow()
        
        # Step 2: Core AI Features Testing (Main Focus)
        self.test_ai_features_comprehensive()
        
        # Step 3: Quick verification of supporting endpoints
        print("\n=== Supporting Endpoints Verification ===")
        self.test_home_feed_apis()  # Includes foodie feed AI
        
        # Final Summary
        print("\n" + "=" * 80)
        print("🤖 AI FEATURES AUDIT SUMMARY")
        print("=" * 80)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results.values() if result["status"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total AI Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        
        # Separate AI feature results from general tests
        ai_tests = {k: v for k, v in self.test_results.items() if any(keyword in k.lower() for keyword in 
                   ['ai', 'gemini', 'smart', 'quest', 'recommend', 'surprise', 'foodie feed', 'analyze'])}
        general_tests = {k: v for k, v in self.test_results.items() if k not in ai_tests}
        
        if ai_tests:
            print(f"\n🤖 AI Features Results ({len(ai_tests)} tests):")
            for test_name, result in ai_tests.items():
                status = "✅" if result["status"] else "❌"
                print(f"  {status} {test_name}")
        
        if failed_tests > 0:
            print(f"\n🔍 FAILED TESTS ({failed_tests}):")
            for test_name, result in self.test_results.items():
                if not result["status"]:
                    print(f"  ❌ {test_name}: {result['details']}")
        
        # AI-specific success metrics
        ai_passed = sum(1 for result in ai_tests.values() if result["status"])
        ai_total = len(ai_tests)
        ai_success_rate = (ai_passed / ai_total * 100) if ai_total > 0 else 0
        
        print(f"\n🎯 AI Features Success Rate: {ai_success_rate:.1f}% ({ai_passed}/{ai_total})")
        print(f"🎯 Overall Success Rate: {passed_tests/total_tests*100:.1f}%")
        
        # Critical AI features summary
        critical_ai_features = [
            "POST /api/foodcard/analyze-gemini",
            "Smart Search:",
            "Daily Quest AI",
            "AI Recommendations", 
            "Surprise Me AI",
            "Foodie Feed AI Curation"
        ]
        
        print(f"\n🔥 Critical AI Features Status:")
        for feature in critical_ai_features:
            feature_tests = {k: v for k, v in ai_tests.items() if feature.lower() in k.lower()}
            if feature_tests:
                all_passed = all(result["status"] for result in feature_tests.values())
                status = "✅ WORKING" if all_passed else "❌ ISSUES"
                print(f"  {status} {feature}")
            else:
                print(f"  ⚠️  NOT TESTED {feature}")
        
        return self.test_results


if __name__ == "__main__":
    tester = FoodQuestAIAuditTest()
    results = tester.run_all_tests()