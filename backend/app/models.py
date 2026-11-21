import enum
import uuid
from datetime import UTC, datetime

from pydantic import EmailStr
from sqlmodel import Field, Relationship, SQLModel


def get_datetime_utc() -> datetime:
    return datetime.now(UTC)


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=128)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(SQLModel):
    email: EmailStr | None = Field(default=None, max_length=255)
    is_active: bool | None = None
    is_superuser: bool | None = None
    full_name: str | None = Field(default=None, max_length=255)
    password: str | None = Field(default=None, min_length=8, max_length=128)


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    items: list[Item] = Relationship(back_populates="owner", cascade_delete=True)
    sessions: list["LearningSession"] = Relationship(  # noqa: UP037
        back_populates="owner", cascade_delete=True
    )
    skill_profiles: list["UserSkillProfile"] = Relationship(  # noqa: UP037
        back_populates="user", cascade_delete=True
    )
    flaws: list["IdentifiedFlaw"] = Relationship(  # noqa: UP037
        back_populates="user", cascade_delete=True
    )


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID
    created_at: datetime | None = None


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(SQLModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime | None = Field(default_factory=get_datetime_utc)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime | None = None


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# --- Learning Sessions & Conversation History ---


class SessionStatus(enum.StrEnum):
    active = "active"
    closed = "closed"
    # Backward compatible aliases
    ACTIVE = "active"
    CLOSED = "closed"


class MessageSender(enum.StrEnum):
    user = "user"
    bot = "bot"
    # Backward compatible aliases
    USER = "user"
    BOT = "bot"


class LearningSessionBase(SQLModel):
    title: str = Field(default="New Session", min_length=1, max_length=255)
    technology: str = Field(default="python", max_length=50)
    status: SessionStatus = Field(default=SessionStatus.ACTIVE)


class LearningSessionCreate(SQLModel):
    title: str | None = Field(default=None, max_length=255)
    technology: str | None = Field(default="python", max_length=50)


class LearningSessionUpdate(SQLModel):
    title: str | None = Field(default=None, max_length=255)
    technology: str | None = Field(default=None, max_length=50)
    status: SessionStatus | None = None


class LearningSession(LearningSessionBase, table=True):
    __tablename__ = "sessions"
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )
    started_at: datetime = Field(default_factory=get_datetime_utc)
    last_active: datetime = Field(default_factory=get_datetime_utc)
    ended_at: datetime | None = None

    owner: User | None = Relationship(back_populates="sessions")
    messages: list["ConversationHistory"] = Relationship(  # noqa: UP037
        back_populates="session", cascade_delete=True
    )
    attempts: list["ExerciseAttempt"] = Relationship(  # noqa: UP037
        back_populates="session", cascade_delete=True
    )


class LearningSessionPublic(LearningSessionBase):
    id: uuid.UUID
    user_id: uuid.UUID
    started_at: datetime
    last_active: datetime
    ended_at: datetime | None = None


class SessionsPublic(SQLModel):
    data: list[LearningSessionPublic]
    count: int


class ConversationHistoryBase(SQLModel):
    sender: MessageSender = Field(default=MessageSender.USER)
    message_text: str = Field(min_length=1)


class ConversationHistoryCreate(SQLModel):
    message_text: str = Field(min_length=1)
    sender: MessageSender = Field(default=MessageSender.USER)


class ConversationHistory(ConversationHistoryBase, table=True):
    __tablename__ = "conversation_history"
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    session_id: uuid.UUID = Field(
        foreign_key="sessions.id", nullable=False, ondelete="CASCADE", index=True
    )
    created_at: datetime = Field(default_factory=get_datetime_utc)

    session: LearningSession | None = Relationship(back_populates="messages")


class ConversationHistoryPublic(ConversationHistoryBase):
    id: uuid.UUID
    session_id: uuid.UUID
    created_at: datetime


class ConversationHistoriesPublic(SQLModel):
    data: list[ConversationHistoryPublic]
    count: int


class SessionWithHistoryPublic(LearningSessionPublic):
    messages: list[ConversationHistoryPublic] = []


# --- Adaptive Learning Models ---


class UserSkillProfileBase(SQLModel):
    technology: str = Field(max_length=50, index=True)
    skill_score: float = Field(default=1.0, ge=1.0, le=10.0)
    total_sessions: int = Field(default=0)


class UserSkillProfile(UserSkillProfileBase, table=True):
    __tablename__ = "user_skill_profiles"
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )

    user: User | None = Relationship(back_populates="skill_profiles")


class UserSkillProfilePublic(UserSkillProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID


class ExerciseAttemptBase(SQLModel):
    prompt: str = Field(nullable=False)
    difficulty_level: float = Field(default=1.0)
    user_code: str | None = Field(default=None)
    passed: bool = Field(default=False)
    time_taken_seconds: int = Field(default=0)


class ExerciseAttempt(ExerciseAttemptBase, table=True):
    __tablename__ = "exercise_attempts"
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    session_id: uuid.UUID = Field(
        foreign_key="sessions.id", nullable=False, ondelete="CASCADE", index=True
    )
    created_at: datetime = Field(default_factory=get_datetime_utc)

    session: LearningSession | None = Relationship(back_populates="attempts")


class ExerciseAttemptPublic(ExerciseAttemptBase):
    id: uuid.UUID
    session_id: uuid.UUID
    created_at: datetime


class IdentifiedFlawBase(SQLModel):
    technology: str = Field(max_length=50, index=True)
    category: str = Field(max_length=100)
    description: str = Field(default="")
    resolved: bool = Field(default=False)


class IdentifiedFlaw(IdentifiedFlawBase, table=True):
    __tablename__ = "identified_flaws"
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )
    created_at: datetime = Field(default_factory=get_datetime_utc)

    user: User | None = Relationship(back_populates="flaws")


class IdentifiedFlawPublic(IdentifiedFlawBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
