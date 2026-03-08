"""
FoodQuest AI Features Focused Testing
Quick validation of all AI endpoints with proper timeout handling
"""
import requests
import json
import base64
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
import time

class QuickAITest:
    def __init__(self):
        self.base_url = "https://foodquest-mobile.preview.emergentagent.com"
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        self.auth_token = None
        self.results = []
        
    def log_result(self, test_name, success, details):
        status = "✅" if success else "❌"
        result = f"{status} {test_name}: {details}"
        print(result)
        self.results.append((test_name, success, details))
        
    def quick_auth(self):
        """Quick authentication"""
        try:
            login_data = {"email": "test@test.com", "password": "test"}
            response = self.session.post(f"{self.base_url}/api/auth/login", 
                                       json=login_data, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if "session_token" in data:
                    self.auth_token = data["session_token"]
                    self.session.headers.update({"Authorization": f"Bearer {self.auth_token}"})
                    return True
        except Exception as e:
            print(f"Auth failed: {e}")
        return False
        
    def test_food_analysis_ai(self):
        """Test Gemini food photo analysis"""
        # Simple base64 food image
        food_b64 = "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAyADIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD9UqKKKACiiigD/9k="
        
        try:
            data = {"image_base64": food_b64, "location": "New York"}
            response = self.session.post(f"{self.base_url}/api/foodcard/analyze-gemini", 
                                       json=data, timeout=30)
            
            if response.status_code == 200:
                result = response.json()
                if result.get("dish_name") and result.get("suggested_caption"):
                    self.log_result("Food Analysis AI (Gemini)", True, 
                                  f"Dish: {result.get('dish_name')}, Confidence: {result.get('confidence', 'N/A')}")
                else:
                    self.log_result("Food Analysis AI (Gemini)", False, 
                                  f"Missing key fields: {list(result.keys())}")
            else:
                self.log_result("Food Analysis AI (Gemini)", False, 
                              f"Failed: {response.status_code}")
                              
        except requests.Timeout:
            self.log_result("Food Analysis AI (Gemini)", False, "Timeout after 30s")
        except Exception as e:
            self.log_result("Food Analysis AI (Gemini)", False, f"Error: {str(e)}")
            
    def test_smart_search_ai(self):
        """Test AI smart search"""
        try:
            data = {"query": "best pizza nearby", "location": "New York"}
            response = self.session.post(f"{self.base_url}/api/smart/search", 
                                       json=data, timeout=20)
            
            if response.status_code == 200:
                result = response.json()
                if result.get("results") and len(result["results"]) >= 5:
                    self.log_result("Smart Search AI", True, 
                                  f"Found {len(result['results'])} results, understood as: '{result.get('understood_as', 'N/A')}'")
                else:
                    self.log_result("Smart Search AI", False, 
                                  f"Too few results: {len(result.get('results', []))}")
            else:
                self.log_result("Smart Search AI", False, f"Failed: {response.status_code}")
                
        except requests.Timeout:
            self.log_result("Smart Search AI", False, "Timeout after 20s")
        except Exception as e:
            self.log_result("Smart Search AI", False, f"Error: {str(e)}")
            
    def test_daily_quests_ai(self):
        """Test AI-generated daily quests"""
        try:
            response = self.session.get(f"{self.base_url}/api/quests/daily?city=New%20York", 
                                      timeout=15)
            
            if response.status_code == 200:
                result = response.json()
                if result.get("title") and result.get("blurb") and len(result.get("blurb", "")) > 30:
                    self.log_result("Daily Quest AI", True, 
                                  f"Generated: '{result.get('title')}' ({result.get('cuisine')})")
                else:
                    self.log_result("Daily Quest AI", False, 
                                  f"Appears to be template: {result.get('title', 'N/A')}")
            else:
                self.log_result("Daily Quest AI", False, f"Failed: {response.status_code}")
                
        except requests.Timeout:
            self.log_result("Daily Quest AI", False, "Timeout after 15s")
        except Exception as e:
            self.log_result("Daily Quest AI", False, f"Error: {str(e)}")
            
    def test_recommendations_ai(self):
        """Test AI recommendations"""
        try:
            data = {"comfort": "dine-out", "cuisine": "italian", "vibe": "romantic", "location": "New York"}
            response = self.session.post(f"{self.base_url}/api/recommendations", 
                                       json=data, timeout=20)
            
            if response.status_code == 200:
                result = response.json()
                recs = result.get("recommendations", [])
                if len(recs) >= 3:
                    self.log_result("AI Recommendations", True, 
                                  f"{len(recs)} personalized recommendations generated")
                else:
                    self.log_result("AI Recommendations", False, 
                                  f"Too few recommendations: {len(recs)}")
            else:
                self.log_result("AI Recommendations", False, f"Failed: {response.status_code}")
                
        except requests.Timeout:
            self.log_result("AI Recommendations", False, "Timeout after 20s")
        except Exception as e:
            self.log_result("AI Recommendations", False, f"Error: {str(e)}")
            
    def test_surprise_me_ai(self):
        """Test AI surprise me feature"""
        try:
            params = {"location": "New York", "vibe": "evening"}
            response = self.session.get(f"{self.base_url}/api/surprise-me", 
                                      params=params, timeout=25)
            
            if response.status_code == 200:
                result = response.json()
                sections = result.get("sections", {})
                expected = ["dine-out", "order-in", "prepare-it"]
                if all(section in sections for section in expected):
                    total_items = sum(len(sections[s].get("cards", [])) for s in expected)
                    self.log_result("Surprise Me AI", True, 
                                  f"3 sections generated with {total_items} total items")
                else:
                    self.log_result("Surprise Me AI", False, 
                                  f"Missing sections: {[s for s in expected if s not in sections]}")
            else:
                self.log_result("Surprise Me AI", False, f"Failed: {response.status_code}")
                
        except requests.Timeout:
            self.log_result("Surprise Me AI", False, "Timeout after 25s")
        except Exception as e:
            self.log_result("Surprise Me AI", False, f"Error: {str(e)}")
            
    def test_foodie_feed_ai(self):
        """Test AI-curated foodie feed"""
        try:
            data = {"location": "New York"}
            response = self.session.post(f"{self.base_url}/api/home/foodie-feed", 
                                       json=data, timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                posts = result.get("posts", [])
                if len(posts) > 0:
                    self.log_result("Foodie Feed AI Curation", True, 
                                  f"{len(posts)} posts curated")
                else:
                    self.log_result("Foodie Feed AI Curation", False, "Empty feed")
            else:
                self.log_result("Foodie Feed AI Curation", False, f"Failed: {response.status_code}")
                
        except requests.Timeout:
            self.log_result("Foodie Feed AI Curation", False, "Timeout after 10s")
        except Exception as e:
            self.log_result("Foodie Feed AI Curation", False, f"Error: {str(e)}")
    
    def run_ai_audit(self):
        """Run focused AI features audit"""
        print("🤖 FoodQuest AI Features - Focused Audit")
        print(f"🌐 Backend: {self.base_url}")
        print("=" * 60)
        
        # Auth first
        print("🔐 Authenticating...")
        auth_success = self.quick_auth()
        if auth_success:
            print("✅ Authentication successful")
        else:
            print("❌ Authentication failed - proceeding without auth")
        
        print("\n🧠 Testing AI Features...")
        
        # Run all AI tests in sequence with timeouts
        tests = [
            self.test_food_analysis_ai,
            self.test_smart_search_ai, 
            self.test_daily_quests_ai,
            self.test_recommendations_ai,
            self.test_surprise_me_ai,
            self.test_foodie_feed_ai
        ]
        
        for test in tests:
            try:
                test()
            except Exception as e:
                print(f"❌ Test {test.__name__} crashed: {e}")
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 AI AUDIT SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for _, success, _ in self.results if success)
        total = len(self.results)
        
        print(f"✅ Passed: {passed}/{total}")
        print(f"❌ Failed: {total - passed}/{total}")
        print(f"🎯 Success Rate: {passed/total*100:.1f}%")
        
        # Critical issues
        failed_tests = [(name, details) for name, success, details in self.results if not success]
        if failed_tests:
            print(f"\n🚨 Failed AI Features:")
            for name, details in failed_tests:
                print(f"  ❌ {name}: {details}")
        
        print(f"\n{'🎉 ALL AI FEATURES WORKING!' if passed == total else '⚠️  SOME AI FEATURES NEED ATTENTION'}")

if __name__ == "__main__":
    tester = QuickAITest()
    tester.run_ai_audit()