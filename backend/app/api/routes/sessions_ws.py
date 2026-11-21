import json
import logging
import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from sqlmodel import Session, col, select

from app.core.db import engine
from app.models import (
    ExerciseAttempt,
    IdentifiedFlaw,
    LearningSession,
    SessionStatus,
    UserSkillProfile,
    get_datetime_utc,
)
from app.services.adaptive_engine import (
    evaluate_user_solution,
    generate_adaptive_exercise,
    recalculate_elo_score,
)

logger = logging.getLogger(__name__)

router = APIRouter()


@router.websocket("/ws/session/{session_id}")
@router.websocket("/api/v1/sessions/ws/{session_id}")
async def session_websocket(websocket: WebSocket, session_id: str):
    await websocket.accept()

    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    with Session(engine) as db:
        session_obj = db.get(LearningSession, session_uuid)
        if not session_obj:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        tech = (session_obj.technology or "python").lower()

        # Retrieve or initialize skill profile
        profile_stmt = select(UserSkillProfile).where(
            UserSkillProfile.user_id == session_obj.user_id,
            UserSkillProfile.technology == tech,
        )
        user_profile = db.exec(profile_stmt).first()
        if not user_profile:
            user_profile = UserSkillProfile(
                user_id=session_obj.user_id,
                technology=tech,
                skill_score=1.0,
                total_sessions=0,
            )
            db.add(user_profile)
            db.commit()
            db.refresh(user_profile)

        # Retrieve unresolved flaws for spaced repetition
        flaws_stmt = (
            select(IdentifiedFlaw)
            .where(
                IdentifiedFlaw.user_id == session_obj.user_id,
                IdentifiedFlaw.technology == tech,
                IdentifiedFlaw.resolved == False,  # noqa: E712
            )
            .order_by(col(IdentifiedFlaw.created_at).asc())
        )
        unresolved_flaws = db.exec(flaws_stmt).all()

    try:
        # 1. Initial Greeting in Single Column Layout
        await websocket.send_json(
            {
                "type": "BOT_STATUS",
                "state": "READY_CHECK",
                "message": f"¡Hola! Vamos a evaluar tu nivel técnico en {tech.capitalize()}. Nivel actual: {user_profile.skill_score:.1f}/10. ¿Estás listo para comenzar?",
            }
        )

        while True:
            data_raw = await websocket.receive_text()
            payload = json.loads(data_raw)
            event_type = payload.get("type")

            if event_type == "USER_READY":
                next_exercise = await generate_adaptive_exercise(
                    technology=tech,
                    skill_score=user_profile.skill_score,
                    flaws=unresolved_flaws,
                )
                await websocket.send_json(
                    {
                        "type": "START_EXERCISE",
                        "layout": "SPLIT_SCREEN",
                        "exercise": next_exercise,
                    }
                )

            elif event_type == "SUBMIT_ANSWER":
                user_code = payload.get("code", "")
                time_taken = payload.get("time_taken_seconds", 0)
                exercise_id = payload.get("exercise_id", "")
                elapsed = payload.get("session_elapsed_seconds", 0)

                evaluation = await evaluate_user_solution(
                    exercise_id=exercise_id,
                    code=user_code,
                    technology=tech,
                )

                with Session(engine) as db:
                    attempt = ExerciseAttempt(
                        session_id=session_uuid,
                        prompt=payload.get("prompt", "Exercise"),
                        difficulty_level=user_profile.skill_score,
                        user_code=user_code,
                        passed=evaluation["passed"],
                        time_taken_seconds=time_taken,
                    )
                    db.add(attempt)

                    if not evaluation["passed"]:
                        flaw = IdentifiedFlaw(
                            user_id=session_obj.user_id,
                            technology=tech,
                            category=evaluation.get("error_category") or "General Flaw",
                            description=evaluation.get("feedback") or "Attempt failed",
                            resolved=False,
                        )
                        db.add(flaw)
                    db.commit()

                if elapsed >= 1800:
                    await websocket.send_json(
                        {
                            "type": "SESSION_TIMEOUT",
                            "layout": "SINGLE_COLUMN",
                            "message": "Hemos completado los 30 minutos de la sesión de evaluación. ¿Tienes alguna duda antes de finalizar?",
                        }
                    )
                else:
                    next_exercise = await generate_adaptive_exercise(
                        technology=tech,
                        skill_score=user_profile.skill_score,
                        flaws=unresolved_flaws,
                    )
                    await websocket.send_json(
                        {
                            "type": "NEXT_EXERCISE",
                            "evaluation": evaluation,
                            "exercise": next_exercise,
                        }
                    )

            elif event_type == "CLOSE_SESSION":
                with Session(engine) as db:
                    attempts_stmt = select(ExerciseAttempt).where(
                        ExerciseAttempt.session_id == session_uuid
                    )
                    attempts = db.exec(attempts_stmt).all()
                    attempts_data = [
                        {"passed": a.passed, "difficulty_level": a.difficulty_level}
                        for a in attempts
                    ]

                    curr_profile = db.exec(profile_stmt).first()
                    if curr_profile:
                        new_score = recalculate_elo_score(
                            curr_profile.skill_score, attempts_data
                        )
                        curr_profile.skill_score = new_score
                        curr_profile.total_sessions += 1
                        db.add(curr_profile)

                    curr_session = db.get(LearningSession, session_uuid)
                    if curr_session:
                        curr_session.status = SessionStatus.CLOSED
                        curr_session.ended_at = get_datetime_utc()
                        curr_session.last_active = get_datetime_utc()
                        db.add(curr_session)

                    db.commit()

                await websocket.send_json(
                    {
                        "type": "TERMINATE_SUCCESS",
                        "redirect": "/dashboard",
                    }
                )
                break

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for session {session_id}")
