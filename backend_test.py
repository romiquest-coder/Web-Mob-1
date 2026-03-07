"""
FoodQuest Production Backend API Testing
Testing specific endpoints at https://gamified-eats.preview.emergentagent.com
Test credentials: test@test.com / test
"""
import requests
import json


class FoodQuestAPITest:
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
    
    def test_ai_features(self):
        """Test AI-powered endpoints"""
        print("\n=== Testing AI Features ===")
        
        # Test 1: Smart Search
        try:
            search_data = {
                "query": "best pizza",
                "location": "New York"
            }
            response = self.session.post(f"{self.base_url}/api/smart/search", json=search_data)
            
            if response.status_code == 200:
                data = response.json()
                self.log_result("POST /api/smart/search", True, f"Smart search completed for 'best pizza': {type(data)} response")
            else:
                self.log_result("POST /api/smart/search", False, f"Smart search failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("POST /api/smart/search", False, f"Smart search request failed: {str(e)}")
        
        # Test 2: Surprise Me
        try:
            response = self.session.get(f"{self.base_url}/api/surprise-me?location=New%20York&vibe=evening")
            
            if response.status_code == 200:
                data = response.json()
                if "sections" in data:
                    self.log_result("GET /api/surprise-me", True, f"Surprise me loaded: {len(data['sections'])} sections")
                else:
                    self.log_result("GET /api/surprise-me", False, f"Surprise me response missing sections: {list(data.keys())}")
            else:
                self.log_result("GET /api/surprise-me", False, f"Surprise me failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("GET /api/surprise-me", False, f"Surprise me request failed: {str(e)}")
        
        # Test 3: Recommendations  
        try:
            rec_data = {
                "comfort": "dine-out",
                "cuisine": "any",
                "vibe": "any",
                "location": "New York"
            }
            response = self.session.post(f"{self.base_url}/api/recommendations", json=rec_data)
            
            if response.status_code == 200:
                data = response.json()
                if "recommendations" in data:
                    self.log_result("POST /api/recommendations", True, f"Recommendations loaded: {len(data['recommendations'])} recommendations")
                else:
                    self.log_result("POST /api/recommendations", False, f"Recommendations response missing required fields: {list(data.keys())}")
            else:
                self.log_result("POST /api/recommendations", False, f"Recommendations failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("POST /api/recommendations", False, f"Recommendations request failed: {str(e)}")
    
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
        """Run all API tests"""
        print("🚀 Starting FoodQuest Production Backend API Tests")
        print(f"📡 Testing backend: {self.base_url}")
        print(f"🔑 Test credentials: test@test.com / test")
        print("=" * 60)
        
        self.test_authentication_flow()
        self.test_home_feed_apis()
        self.test_ai_features()
        self.test_social_features()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results.values() if result["status"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        
        if failed_tests > 0:
            print("\n🔍 FAILED TESTS:")
            for test_name, result in self.test_results.items():
                if not result["status"]:
                    print(f"  ❌ {test_name}: {result['details']}")
        
        print(f"\n🎯 Success Rate: {passed_tests/total_tests*100:.1f}%")
        
        return self.test_results


if __name__ == "__main__":
    tester = FoodQuestAPITest()
    results = tester.run_all_tests()