from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from starlette.responses import Response

from app import main
from app.config import Settings


def test_auth_me_returns_csrf_cookie_for_authenticated_user(monkeypatch):
    user = SimpleNamespace(
        id=1,
        username="test-user",
        name="Test User",
        email="test@example.com",
        avatar_url=None,
        college=None,
        department=None,
        semester=None,
    )
    monkeypatch.setitem(main.app.dependency_overrides, main.me, lambda: user)

    client = TestClient(main.app, cookies={"csrf": "csrf-token"})
    response = client.get("/auth/me")

    assert response.status_code == 200
    assert response.json()["csrf"] == "csrf-token"


def test_cookie_uses_configured_samesite_and_secure_flags(monkeypatch):
    monkeypatch.setattr(main.S, "COOKIE_SAMESITE", "none")
    monkeypatch.setattr(main.S, "COOKIE_SECURE", True)
    response = Response()

    main._cookie(response, "session", "session-token")

    cookie_header = response.headers["set-cookie"].lower()
    assert "samesite=none" in cookie_header
    assert "secure" in cookie_header


def test_samesite_none_requires_secure_cookies():
    with pytest.raises(ValidationError):
        Settings(COOKIE_SAMESITE="none", COOKIE_SECURE=False)
