import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_create_session_requires_auth():
    """Test that session creation requires authentication."""
    response = client.post("/api/sessions", json={
        "mentor_id": "12345678-1234-1234-1234-123456789012",
        "student_id": "87654321-1234-1234-1234-123456789012",
        "scheduled_at": "2026-12-20T10:00:00Z"
    })
    assert response.status_code in [401, 403]

def test_list_sessions_requires_auth():
    """Test that listing sessions requires authentication."""
    response = client.get("/api/sessions")
    assert response.status_code in [401, 403]

def test_get_session_by_id_requires_auth():
    """Test that getting a session by ID requires authentication."""
    response = client.get("/api/sessions/12345678-1234-1234-1234-123456789012")
    assert response.status_code in [401, 403]

def test_get_session_by_room_id_requires_auth():
    """Test that getting session by room ID requires authentication."""
    response = client.get("/api/sessions/room/test-room-123")
    assert response.status_code in [401, 403]

def test_pending_requests_requires_auth():
    """Test that pending requests endpoint requires authentication."""
    response = client.get("/api/sessions/pending")
    assert response.status_code in [401, 403]

def test_accept_session_requires_auth():
    """Test that accepting a session requires authentication."""
    response = client.post("/api/sessions/test-session-id/accept")
    assert response.status_code in [401, 403]

def test_reject_session_requires_auth():
    """Test that rejecting a session requires authentication."""
    response = client.post("/api/sessions/test-session-id/reject")
    assert response.status_code in [401, 403]

def test_update_session_document_requires_auth():
    """Test that updating session document requires authentication."""
    response = client.post("/api/sessions/test-session-id/document", json={
        "language": "javascript",
        "document_content": {}
    })
    assert response.status_code in [401, 403]
