#!/usr/bin/env python3
"""
FoodQuest Backend API Testing
Tests critical backend endpoints for the review request.
"""

import requests
import json
import sys
from typing import Dict, Any, Optional

# Backend URL from frontend env
BACKEND_URL = "https://foodquest-mobile.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

# Test credentials
TEST_EMAIL = "test@test.com"
TEST_PASSWORD = "test"

class FoodQuestAPITester:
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

    def test_health_check(self) -> bool:
        """Test GET /api/health endpoint."""
        try:
            response = requests.get(f"{API_BASE}/health", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "ok" and data.get("database") == "connected":
                    self.log_result(
                        "Health Check", 
                        True, 
                        f"Backend healthy, database connected. Version: {data.get('version', 'unknown')}"
                    )
                    return True
                else:
                    self.log_result(
                        "Health Check", 
                        False, 
                        f"Health check failed: {data}"
                    )
                    return False
            else:
                self.log_result(
                    "Health Check", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Health Check", False, f"Exception: {str(e)}")
            return False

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
                        f"Login successful. User ID: {self.user_id}, Token length: {len(self.session_token)}"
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

    def test_auth_me(self) -> bool:
        """Test GET /api/auth/me endpoint with Authorization header."""
        if not self.session_token:
            self.log_result("Auth Me", False, "No session token available")
            return False
            
        try:
            headers = {
                "Authorization": f"Bearer {self.session_token}"
            }
            
            response = requests.get(
                f"{API_BASE}/auth/me",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "user_id" in data and data["user_id"] == self.user_id:
                    self.log_result(
                        "Auth Me", 
                        True, 
                        f"Session valid. User: {data.get('name', 'Unknown')} ({data.get('email', 'No email')})"
                    )
                    return True
                else:
                    self.log_result(
                        "Auth Me", 
                        False, 
                        f"Auth me failed: {data}"
                    )
                    return False
            else:
                self.log_result(
                    "Auth Me", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Auth Me", False, f"Exception: {str(e)}")
            return False

    def test_home_feed(self) -> bool:
        """Test POST /api/home/feed endpoint."""
        if not self.user_id:
            self.log_result("Home Feed", False, "No user ID available")
            return False
            
        try:
            feed_data = {
                "user_id": self.user_id,
                "location": "New York"
            }
            
            response = requests.post(
                f"{API_BASE}/home/feed",
                json=feed_data,
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                
                # Check if response has expected structure
                if isinstance(data, dict):
                    sections = []
                    if "restaurants" in data:
                        sections.append(f"restaurants ({len(data['restaurants'])})")
                    if "deals" in data:
                        sections.append(f"deals ({len(data['deals'])})")
                    if "events" in data:
                        sections.append(f"events ({len(data['events'])})")
                    if "quests" in data:
                        sections.append(f"quests ({len(data['quests'])})")
                    if "foodie_posts" in data:
                        sections.append(f"foodie_posts ({len(data['foodie_posts'])})")
                    
                    self.log_result(
                        "Home Feed", 
                        True, 
                        f"Feed retrieved successfully. Sections: {', '.join(sections) if sections else 'none'}"
                    )
                    return True
                else:
                    self.log_result(
                        "Home Feed", 
                        False, 
                        f"Unexpected response format: {type(data)}"
                    )
                    return False
            else:
                self.log_result(
                    "Home Feed", 
                    False, 
                    f"HTTP {response.status_code}: {response.text}"
                )
                return False
                
        except Exception as e:
            self.log_result("Home Feed", False, f"Exception: {str(e)}")
            return False

    def test_mongodb_indexes(self) -> bool:
        """Check MongoDB indexes by examining backend logs."""
        try:
            import subprocess
            result = subprocess.run(
                ["tail", "-n", "50", "/var/log/supervisor/backend.err.log"],
                capture_output=True,
                text=True,
                timeout=10
            )
            
            logs = result.stdout
            
            # Check for clean MongoDB index creation
            if "MongoDB indexes created/verified" in logs:
                # Look for the most recent startup sequence - find the last "MongoDB indexes created/verified"
                lines = logs.strip().split('\n')
                recent_startup_logs = []
                
                # Find the last occurrence of "MongoDB indexes created/verified" and get logs around it
                for i, line in enumerate(lines):
                    if "MongoDB indexes created/verified" in line:
                        # Get logs from 10 lines before this message to end
                        start_idx = max(0, i - 10)
                        recent_startup_logs = lines[start_idx:]
                        break
                
                recent_logs_str = '\n'.join(recent_startup_logs)
                
                # Check if there are any TTL index errors in the most recent startup
                if ("expireAfterSeconds" in recent_logs_str and 
                    "null" in recent_logs_str and 
                    "Index creation warning" in recent_logs_str):
                    self.log_result(
                        "MongoDB Indexes", 
                        False, 
                        "TTL index error found in recent startup sequence"
                    )
                    return False
                else:
                    self.log_result(
                        "MongoDB Indexes", 
                        True, 
                        "MongoDB indexes created/verified successfully in latest startup without errors"
                    )
                    return True
            else:
                self.log_result(
                    "MongoDB Indexes", 
                    False, 
                    "No 'MongoDB indexes created/verified' message found in recent logs"
                )
                return False
                
        except Exception as e:
            self.log_result("MongoDB Indexes", False, f"Exception checking logs: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all critical backend tests."""
        print(f"\n🚀 Starting FoodQuest Backend API Tests")
        print(f"📍 Target: {API_BASE}")
        print(f"🔐 Test Account: {TEST_EMAIL}")
        print("=" * 60)
        
        # Test sequence as requested
        tests = [
            ("Health Check", self.test_health_check),
            ("Auth Login", self.test_auth_login),
            ("Auth Me", self.test_auth_me),
            ("Home Feed", self.test_home_feed),
            ("MongoDB Indexes", self.test_mongodb_indexes)
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            print(f"\n📋 Running {test_name}...")
            if test_func():
                passed += 1
        
        print("\n" + "=" * 60)
        print(f"📊 TEST SUMMARY: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 ALL TESTS PASSED - Backend is working correctly!")
        else:
            print(f"⚠️  {total - passed} test(s) failed - See details above")
        
        return passed == total

def main():
    """Main test runner."""
    tester = FoodQuestAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()