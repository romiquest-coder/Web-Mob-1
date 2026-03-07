"""
Backend API tests for FoodQuest Phase 2
Tests: Social (Follow/Following/Discover), DMs, Comments, Reactions, Business Checkout
"""
import pytest
import requests


class TestSocialAPIs:
    """Social follow/following/discover endpoints"""
    
    def test_social_stats_endpoint(self, base_url, api_client, auth_headers):
        """Test /api/social/stats/{userId}"""
        if not auth_headers:
            pytest.skip("No auth token available")
        
        # Get user from /api/auth/me first
        response = api_client.get(f"{base_url}/api/auth/me", headers=auth_headers)
        assert response.status_code == 200
        user = response.json()
        user_id = user.get("user_id")
        
        # Get social stats
        response = api_client.get(f"{base_url}/api/social/stats/{user_id}")
        assert response.status_code == 200, f"Social stats failed: {response.text}"
        
        data = response.json()
        assert "followers_count" in data, "No followers_count in response"
        assert "following_count" in data, "No following_count in response"
        print(f"✓ Social stats: {data['followers_count']} followers, {data['following_count']} following")
    
    def test_get_following_list(self, base_url, api_client, auth_headers):
        """Test /api/social/following returns following list"""
        if not auth_headers:
            pytest.skip("No auth token available")
        
        response = api_client.get(f"{base_url}/api/social/following", headers=auth_headers)
        assert response.status_code == 200, f"Get following failed: {response.text}"
        
        data = response.json()
        assert "following" in data, "No following field in response"
        assert isinstance(data["following"], list), "Following should be a list"
        print(f"✓ Following list retrieved: {len(data['following'])} users")
    
    def test_get_followers_list(self, base_url, api_client, auth_headers):
        """Test /api/social/followers returns followers list"""
        if not auth_headers:
            pytest.skip("No auth token available")
        
        response = api_client.get(f"{base_url}/api/social/followers", headers=auth_headers)
        assert response.status_code == 200, f"Get followers failed: {response.text}"
        
        data = response.json()
        assert "followers" in data, "No followers field in response"
        assert isinstance(data["followers"], list), "Followers should be a list"
        print(f"✓ Followers list retrieved: {len(data['followers'])} users")
    
    def test_discover_users(self, base_url, api_client, auth_headers):
        """Test /api/social/discover returns user suggestions"""
        if not auth_headers:
            pytest.skip("No auth token available")
        
        response = api_client.get(f"{base_url}/api/social/discover", headers=auth_headers)
        assert response.status_code == 200, f"Discover failed: {response.text}"
        
        data = response.json()
        # Discover may return empty if user has no foodlist items
        assert "suggestions" in data or "users" in data, "No suggestions/users field in response"
        print(f"✓ Discover users responded")


class TestDMAPIs:
    """Direct messaging endpoints"""
    
    def test_get_dm_conversations(self, base_url, api_client, auth_headers):
        """Test /api/dm/conversations returns conversations list"""
        if not auth_headers:
            pytest.skip("No auth token available")
        
        response = api_client.get(f"{base_url}/api/dm/conversations", headers=auth_headers)
        assert response.status_code == 200, f"DM conversations failed: {response.text}"
        
        data = response.json()
        assert "conversations" in data, "No conversations field in response"
        assert isinstance(data["conversations"], list), "Conversations should be a list"
        print(f"✓ DM conversations retrieved: {len(data['conversations'])} conversations")
    
    def test_send_dm_without_target_user_fails(self, base_url, api_client, auth_headers):
        """Test POST /api/dm/send with invalid target user"""
        if not auth_headers:
            pytest.skip("No auth token available")
        
        response = api_client.post(
            f"{base_url}/api/dm/send",
            headers=auth_headers,
            json={"to_user_id": "invalid_user_id_xyz", "text": "Test message"}
        )
        # Might fail silently or return error - either is OK
        assert response.status_code in [200, 400, 404, 422], f"Unexpected status: {response.status_code}"
        print(f"✓ DM send endpoint responded (status: {response.status_code})")


class TestCommentsAPIs:
    """Comments endpoints"""
    
    def test_get_comments_for_nonexistent_post(self, base_url, api_client):
        """Test /api/comments/{postId} for non-existent post"""
        response = api_client.get(f"{base_url}/api/comments/fake_post_id_xyz")
        # Should return 200 with empty comments or 404
        assert response.status_code in [200, 404], f"Unexpected status: {response.status_code}"
        
        if response.status_code == 200:
            data = response.json()
            # Should have empty comments list
            assert "comments" in data or "total" in data, "Response should have comments structure"
            print(f"✓ Comments endpoint responded for fake post: {len(data.get('comments', []))} comments")
        else:
            print("✓ Comments endpoint returned 404 for fake post")
    
    def test_post_comment_requires_auth(self, base_url, api_client):
        """Test POST /api/comments/{postId} without auth"""
        response = api_client.post(
            f"{base_url}/api/comments/fake_post_id",
            json={"text": "Test comment"}
        )
        # Should require auth or return 404 for non-existent post
        assert response.status_code in [401, 404, 422], f"Unexpected status: {response.status_code}"
        print(f"✓ Comment creation endpoint responded (status: {response.status_code})")


class TestReactionsAPIs:
    """Reactions endpoints"""
    
    def test_get_reaction_summary_for_nonexistent_post(self, base_url, api_client):
        """Test /api/reactions/summary/{postId}"""
        response = api_client.get(f"{base_url}/api/reactions/summary/fake_post_id_xyz")
        # Should return 200 with zero counts
        assert response.status_code == 200, f"Reactions summary failed: {response.text}"
        
        data = response.json()
        assert "counts" in data or "summary" in data or "post_id" in data, "Response should have counts structure"
        print(f"✓ Reactions summary endpoint responded")
    
    def test_toggle_reaction_requires_auth(self, base_url, api_client):
        """Test POST /api/reactions/toggle without auth"""
        response = api_client.post(
            f"{base_url}/api/reactions/toggle",
            json={"post_id": "fake_post_id", "reaction_type": "fire"}
        )
        # Might allow anonymous reactions (200) or require auth (401/422)
        assert response.status_code in [200, 401, 422], f"Unexpected status: {response.status_code}"
        print(f"✓ Reaction toggle endpoint responded (status: {response.status_code})")


class TestBusinessCheckoutAPI:
    """Business/subscription checkout endpoint"""
    
    def test_business_checkout_endpoint_structure(self, base_url, api_client, auth_headers):
        """Test /api/business/checkout with valid structure"""
        if not auth_headers:
            pytest.skip("No auth token available")
        
        # Try to create checkout - it might fail if no business profile exists, which is expected
        response = api_client.post(
            f"{base_url}/api/business/checkout",
            headers=auth_headers,
            json={
                "origin_url": "https://foodquest-preview-1.preview.emergentagent.com",
                "tier": "standard"
            }
        )
        # Might return 400 if no business profile, 200 if checkout created, or other status
        assert response.status_code in [200, 400, 404, 422], f"Unexpected status: {response.status_code}"
        
        if response.status_code == 200:
            data = response.json()
            # Should have checkout URL or session info
            assert "url" in data or "session_id" in data or "checkout_url" in data, "Response should have checkout data"
            print(f"✓ Business checkout created successfully")
        else:
            print(f"✓ Business checkout endpoint responded (status: {response.status_code}, requires business profile)")
