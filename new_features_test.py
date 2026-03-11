#!/usr/bin/env python3
"""
FoodQuest New Features Backend API Testing
Tests the new feature APIs as specified in review request.
Target: https://food-native.preview.emergentagent.com
"""

import requests
import json
import sys
from typing import Dict, Any, Optional

# Backend URL from review request
BACKEND_URL = "https://food-native.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

# Test credentials from review request
TEST_EMAIL = "test@test.com"
TEST_PASSWORD = "test"

class NewFeaturesAPITester:
    def __init__(self):
        self.session_token = None
        self.user_id = None
        self.test_results = []

    def log_result(self, test_name: str, success: bool, details: str, response_data: Any = None):
        """Log test result with details."""
        status = "✅ PASS" if success else "❌ FAIL"
        self.test_results.append({
            "test": test_name,
            "status": status,
            "success": success,
            "details": details,
            "response_data": response_data
        })
        print(f"{status} {test_name}: {details}")

    def get_auth_headers(self) -> Dict[str, str]:
        """Get headers with session token as both Cookie and Authorization."""
        if not self.session_token:
            return {"Content-Type": "application/json"}
        return {
            "Cookie": f"session_token={self.session_token}",
            "Authorization": f"Bearer {self.session_token}",
            "Content-Type": "application/json"
        }

    def test_auth_login(self) -> bool:
        """Test POST /api/auth/login endpoint."""
        try:
            login_data = {
                "email": TEST_EMAIL,
                "password": TEST_PASSWORD
            }
            
            response = requests.post(
                f"{API_BASE}/auth/login",
                json=login_data,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "session_token" in data and "user" in data and "user_id" in data["user"]:
                    self.session_token = data["session_token"]
                    self.user_id = data["user"]["user_id"]
                    self.log_result(
                        "Auth Login", 
                        True, 
                        f"Login successful. User ID: {self.user_id}, Token: {self.session_token[:20]}..."
                    )
                    return True
                else:
                    self.log_result(
                        "Auth Login", 
                        False, 
                        f"Login response missing required fields: {data}"
                    )
                    return False
            else:
                self.log_result(
                    "Auth Login", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Auth Login", False, f"Exception: {str(e)}")
            return False

    def test_social_stats(self) -> bool:
        """Test GET /api/social/stats/{user_id} endpoint."""
        if not self.user_id:
            self.log_result("Social Stats", False, "No user ID available")
            return False
            
        try:
            headers = self.get_auth_headers()
            
            response = requests.get(
                f"{API_BASE}/social/stats/{self.user_id}",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "Social Stats", 
                    True, 
                    f"Social stats retrieved: followers={data.get('followers', 'unknown')}, following={data.get('following', 'unknown')}"
                )
                return True
            else:
                self.log_result(
                    "Social Stats", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Social Stats", False, f"Exception: {str(e)}")
            return False

    def test_social_follow(self) -> bool:
        """Test POST /api/social/follow/{user_id} endpoint."""
        if not self.user_id:
            self.log_result("Social Follow", False, "No user ID available")
            return False
            
        try:
            headers = self.get_auth_headers()
            
            response = requests.post(
                f"{API_BASE}/social/follow/{self.user_id}",
                headers=headers,
                timeout=10
            )
            
            # Note: May fail if following self - that's OK per review request
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "Social Follow", 
                    True, 
                    f"Follow action completed: {data}"
                )
                return True
            elif response.status_code == 400 and "self" in response.text.lower():
                self.log_result(
                    "Social Follow", 
                    True, 
                    "Follow self blocked (expected behavior)"
                )
                return True
            else:
                self.log_result(
                    "Social Follow", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Social Follow", False, f"Exception: {str(e)}")
            return False

    def test_foodlist_privacy_get(self) -> bool:
        """Test GET /api/foodlist/privacy endpoint."""
        try:
            headers = self.get_auth_headers()
            
            response = requests.get(
                f"{API_BASE}/foodlist/privacy",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "Foodlist Privacy Get", 
                    True, 
                    f"Privacy settings retrieved: is_public={data.get('is_public', 'unknown')}"
                )
                return True
            else:
                self.log_result(
                    "Foodlist Privacy Get", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Foodlist Privacy Get", False, f"Exception: {str(e)}")
            return False

    def test_foodlist_privacy_put(self) -> bool:
        """Test PUT /api/foodlist/privacy endpoint."""
        try:
            headers = self.get_auth_headers()
            privacy_data = {"is_public": True}
            
            response = requests.put(
                f"{API_BASE}/foodlist/privacy",
                json=privacy_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "Foodlist Privacy Put", 
                    True, 
                    f"Privacy settings updated: {data}"
                )
                return True
            else:
                self.log_result(
                    "Foodlist Privacy Put", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Foodlist Privacy Put", False, f"Exception: {str(e)}")
            return False

    def test_not_my_vibe(self) -> bool:
        """Test POST /api/preferences/not-my-vibe endpoint."""
        try:
            headers = self.get_auth_headers()
            vibe_data = {
                "item_name": "Sushi",
                "cuisine": "Japanese",
                "category": "dine_out",
                "reason": "not_interested",
                "source": "surprise_me"
            }
            
            response = requests.post(
                f"{API_BASE}/preferences/not-my-vibe",
                json=vibe_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "Not My Vibe", 
                    True, 
                    f"Preference recorded: {data}"
                )
                return True
            else:
                self.log_result(
                    "Not My Vibe", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Not My Vibe", False, f"Exception: {str(e)}")
            return False

    def test_collection_sets_featured(self) -> bool:
        """Test GET /api/collection-sets/featured endpoint."""
        try:
            headers = self.get_auth_headers()
            
            response = requests.get(
                f"{API_BASE}/collection-sets/featured",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                sets_count = len(data) if isinstance(data, list) else "unknown"
                self.log_result(
                    "Collection Sets Featured", 
                    True, 
                    f"Featured collection sets retrieved: {sets_count} sets"
                )
                return True
            else:
                self.log_result(
                    "Collection Sets Featured", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Collection Sets Featured", False, f"Exception: {str(e)}")
            return False

    def test_collection_sets_progress(self) -> bool:
        """Test GET /api/collection-sets/my/progress endpoint."""
        try:
            headers = self.get_auth_headers()
            
            response = requests.get(
                f"{API_BASE}/collection-sets/my/progress",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "Collection Sets Progress", 
                    True, 
                    f"User progress retrieved: {data}"
                )
                return True
            else:
                self.log_result(
                    "Collection Sets Progress", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Collection Sets Progress", False, f"Exception: {str(e)}")
            return False

    def test_ai_chat(self) -> bool:
        """Test POST /api/smart/chat endpoint."""
        try:
            headers = self.get_auth_headers()
            chat_data = {
                "message": "best pizza",
                "session_id": None,
                "location": "New York"
            }
            
            response = requests.post(
                f"{API_BASE}/smart/chat",
                json=chat_data,
                headers=headers,
                timeout=30  # AI might be slower
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "AI Chat", 
                    True, 
                    f"AI chat response received: {str(data)[:100]}..."
                )
                return True
            else:
                self.log_result(
                    "AI Chat", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("AI Chat", False, f"Exception: {str(e)}")
            return False

    def test_public_profile(self) -> bool:
        """Test GET /api/auth/public-profile/{user_id} endpoint."""
        if not self.user_id:
            self.log_result("Public Profile", False, "No user ID available")
            return False
            
        try:
            # No auth headers needed for public endpoint
            response = requests.get(
                f"{API_BASE}/auth/public-profile/{self.user_id}",
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_result(
                    "Public Profile", 
                    True, 
                    f"Public profile retrieved: name={data.get('name', 'unknown')}, public_data_count={len(data)}"
                )
                return True
            else:
                self.log_result(
                    "Public Profile", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Public Profile", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all new feature API tests."""
        print(f"\n🚀 Starting FoodQuest New Features API Tests")
        print(f"📍 Target: {API_BASE}")
        print(f"🔐 Test Account: {TEST_EMAIL}")
        print("=" * 70)
        
        # Test sequence as requested in review request
        tests = [
            ("Auth Login", self.test_auth_login),
            ("Social Stats", self.test_social_stats),
            ("Social Follow", self.test_social_follow),
            ("Foodlist Privacy Get", self.test_foodlist_privacy_get),
            ("Foodlist Privacy Put", self.test_foodlist_privacy_put),
            ("Not My Vibe", self.test_not_my_vibe),
            ("Collection Sets Featured", self.test_collection_sets_featured),
            ("Collection Sets Progress", self.test_collection_sets_progress),
            ("AI Chat", self.test_ai_chat),
            ("Public Profile", self.test_public_profile)
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            print(f"\n📋 Running {test_name}...")
            if test_func():
                passed += 1
        
        print("\n" + "=" * 70)
        print(f"📊 NEW FEATURES TEST SUMMARY: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 ALL NEW FEATURE TESTS PASSED!")
        else:
            print(f"⚠️  {total - passed} test(s) failed - See details above")
        
        return passed == total

def main():
    """Main test runner."""
    tester = NewFeaturesAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()