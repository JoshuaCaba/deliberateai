import uuid

from fastapi.testclient import TestClient

from app.core.config import settings
from app.services.adaptive_engine import recalculate_elo_score


def test_create_and_read_session(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    # 1. Create a session
    payload = {
        "title": "Prueba de Algoritmos",
        "technology": "python",
    }
    response = client.post(
        f"{settings.API_V1_STR}/sessions/",
        headers=superuser_token_headers,
        json=payload,
    )
    assert response.status_code == 200
    created = response.json()
    assert created["title"] == payload["title"]
    assert created["technology"] == "python"
    assert created["status"] == "active"
    session_id = created["id"]

    # 2. Read back the session with history
    response = client.get(
        f"{settings.API_V1_STR}/sessions/{session_id}",
        headers=superuser_token_headers,
    )
    assert response.status_code == 200
    read_data = response.json()
    assert read_data["id"] == session_id
    assert read_data["title"] == payload["title"]
    assert "messages" in read_data

    # 3. Read list of sessions
    response = client.get(
        f"{settings.API_V1_STR}/sessions/",
        headers=superuser_token_headers,
    )
    assert response.status_code == 200
    sessions_list = response.json()
    assert sessions_list["count"] >= 1
    assert any(s["id"] == session_id for s in sessions_list["data"])


def test_session_not_found(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/sessions/{uuid.uuid4()}",
        headers=superuser_token_headers,
    )
    assert response.status_code == 404


def test_recalculate_elo_score() -> None:
    # Starting score: 2.0
    # Attempt: 1 passed out of 1, difficulty 2.0
    attempts = [{"passed": True, "difficulty_level": 2.0}]
    new_score = recalculate_elo_score(2.0, attempts, k_factor=0.5)
    # Passed -> score should increase
    assert new_score > 2.0

    # Failed attempt -> score should decrease or clamp to 1.0
    failed_attempts = [{"passed": False, "difficulty_level": 5.0}]
    lower_score = recalculate_elo_score(5.0, failed_attempts, k_factor=0.5)
    assert lower_score < 5.0
