import pytest
import requests
import os

@pytest.fixture(scope="session")
def base_url():
    """Get base URL from environment"""
    # Try multiple env vars or use default
    url = os.environ.get('EXPO_PUBLIC_API_URL') or os.environ.get('EXPO_PUBLIC_BACKEND_URL') or 'https://foodquest-preview-1.preview.emergentagent.com'
    return url.rstrip('/')

@pytest.fixture(scope="session")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="session")
def test_user_credentials():
    """Test user credentials"""
    return {
        "email": "test@test.com",
        "password": "test"
    }

@pytest.fixture(scope="session")
def auth_token(base_url, api_client, test_user_credentials):
    """Get auth token for test user"""
    try:
        response = api_client.post(
            f"{base_url}/api/auth/login",
            json=test_user_credentials
        )
        if response.status_code == 200:
            data = response.json()
            return data.get("session_token")
        return None
    except Exception:
        return None

@pytest.fixture
def auth_headers(auth_token):
    """Headers with auth token"""
    if auth_token:
        return {"Authorization": f"Bearer {auth_token}"}
    return {}
