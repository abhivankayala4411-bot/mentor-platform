import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    """Test health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "Mentor Platform"
    assert data["version"] == "1.0.0"
    assert "database" in data

def test_openapi_schema():
    """Test that OpenAPI schema is accessible."""
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert "paths" in schema
    assert "/api/auth/register" in schema["paths"]
    assert "/api/auth/login" in schema["paths"]
    assert "/api/auth/me" in schema["paths"]

def test_register_endpoint_exists():
    """Test that register endpoint exists."""
    response = client.post("/api/auth/register", json={
        "supabase_user_id": "12345678-1234-1234-1234-123456789012",
        "email": "test@example.com",
        "name": "Test User",
        "role": "student"
    })
    # Without Supabase JWT secret configured, endpoint processes request
    assert response.status_code in [200, 401, 403, 500]

def test_me_endpoint_requires_auth():
    """Test that /auth/me requires authentication."""
    response = client.get("/api/auth/me")
    assert response.status_code in [401, 403]

def test_mentors_endpoint_requires_auth():
    """Test that /api/mentors requires authentication."""
    response = client.get("/api/mentors")
    assert response.status_code in [401, 403]

def test_sessions_endpoint_requires_auth():
    """Test that /api/sessions requires authentication."""
    response = client.get("/api/sessions")
    assert response.status_code in [401, 403]
