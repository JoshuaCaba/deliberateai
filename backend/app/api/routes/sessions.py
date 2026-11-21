import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from sqlmodel import col, func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import (
    ConversationHistory,
    ConversationHistoryCreate,
    ConversationHistoryPublic,
    LearningSession,
    LearningSessionCreate,
    LearningSessionPublic,
    Message,
    SessionsPublic,
    SessionWithHistoryPublic,
    get_datetime_utc,
)

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.get("/", response_model=SessionsPublic)
def read_sessions(
    session: SessionDep, current_user: CurrentUser, skip: int = 0, limit: int = 100
) -> Any:
    """
    Retrieve current user's learning sessions.
    """
    if current_user.is_superuser:
        count_statement = select(func.count()).select_from(LearningSession)
        count = session.exec(count_statement).one()
        statement = (
            select(LearningSession)
            .order_by(col(LearningSession.last_active).desc())
            .offset(skip)
            .limit(limit)
        )
        sessions = session.exec(statement).all()
    else:
        count_statement = (
            select(func.count())
            .select_from(LearningSession)
            .where(LearningSession.user_id == current_user.id)
        )
        count = session.exec(count_statement).one()
        statement = (
            select(LearningSession)
            .where(LearningSession.user_id == current_user.id)
            .order_by(col(LearningSession.last_active).desc())
            .offset(skip)
            .limit(limit)
        )
        sessions = session.exec(statement).all()

    return SessionsPublic(
        data=[LearningSessionPublic.model_validate(s) for s in sessions],
        count=count,
    )


@router.post("/", response_model=LearningSessionPublic)
def create_session(
    *, session: SessionDep, current_user: CurrentUser, session_in: LearningSessionCreate
) -> Any:
    """
    Create a new learning session for the current user.
    """
    title = (session_in.title or "").strip() or "New Learning Session"
    tech = (session_in.technology or "python").strip().lower()
    db_session = LearningSession(
        title=title,
        technology=tech,
        user_id=current_user.id,
    )
    session.add(db_session)
    session.commit()
    session.refresh(db_session)
    return db_session


@router.get("/{id}", response_model=SessionWithHistoryPublic)
def read_session(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Any:
    """
    Get a specific learning session along with its conversation history.
    """
    db_session = session.get(LearningSession, id)
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found")
    if not current_user.is_superuser and (db_session.user_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    msg_statement = (
        select(ConversationHistory)
        .where(ConversationHistory.session_id == id)
        .order_by(col(ConversationHistory.created_at).asc())
    )
    messages = session.exec(msg_statement).all()

    session_data = LearningSessionPublic.model_validate(db_session).model_dump()
    session_data["messages"] = [
        ConversationHistoryPublic.model_validate(m) for m in messages
    ]
    return SessionWithHistoryPublic(**session_data)


@router.delete("/{id}", response_model=Message)
def delete_session(
    session: SessionDep, current_user: CurrentUser, id: uuid.UUID
) -> Any:
    """
    Delete a learning session.
    """
    db_session = session.get(LearningSession, id)
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found")
    if not current_user.is_superuser and (db_session.user_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    session.delete(db_session)
    session.commit()
    return Message(message="Session deleted successfully")


@router.post("/{id}/messages", response_model=ConversationHistoryPublic)
def add_message_to_session(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    id: uuid.UUID,
    message_in: ConversationHistoryCreate,
) -> Any:
    """
    Add a message to a session's conversation history and update last_active.
    """
    db_session = session.get(LearningSession, id)
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found")
    if not current_user.is_superuser and (db_session.user_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    message = ConversationHistory(
        session_id=id,
        sender=message_in.sender,
        message_text=message_in.message_text,
    )
    db_session.last_active = get_datetime_utc()
    session.add(message)
    session.add(db_session)
    session.commit()
    session.refresh(message)
    return message
