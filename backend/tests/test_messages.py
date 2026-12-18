import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_get_chat_history_requires_auth():
    """Test that getting chat history requires authentication."""
    response = client.get("/api/messages/test-session-id")
    assert response.status_code in [401, 403]

def test_send_message_requires_auth():
    """Test that sending a message requires authentication."""
    response = client.post("/api/messages", json={
        "session_id": "12345678-1234-1234-1234-123456789012",
        "sender_id": "87654321-1234-1234-1234-123456789012",
        "message": "Hello, world!",
        "message_type": "text"
    })
    assert response.status_code in [401, 403]
