"""Add sessions and conversation history tables

Revision ID: c8f2a1b94d10
Revises: fe56fa70289e
Create Date: 2026-10-25 21:05:00.000000

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel.sql.sqltypes
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'c8f2a1b94d10'
down_revision = 'fe56fa70289e'
branch_labels = None
depends_on = None


def upgrade():
    # Define enum types safely
    op.execute("DO $$ BEGIN CREATE TYPE sessionstatus AS ENUM ('active', 'closed'); EXCEPTION WHEN duplicate_object THEN null; END $$;")
    op.execute("DO $$ BEGIN CREATE TYPE messagesender AS ENUM ('user', 'bot'); EXCEPTION WHEN duplicate_object THEN null; END $$;")

    status_enum = postgresql.ENUM('active', 'closed', name='sessionstatus', create_type=False)
    sender_enum = postgresql.ENUM('user', 'bot', name='messagesender', create_type=False)

    op.create_table(
        'sessions',
        sa.Column('title', sqlmodel.sql.sqltypes.AutoString(length=255), nullable=False),
        sa.Column('status', status_enum, nullable=False),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('last_active', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_sessions_user_id'), 'sessions', ['user_id'], unique=False)

    op.create_table(
        'conversation_history',
        sa.Column('sender', sender_enum, nullable=False),
        sa.Column('message_text', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('session_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['session_id'], ['sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_conversation_history_session_id'), 'conversation_history', ['session_id'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_conversation_history_session_id'), table_name='conversation_history')
    op.drop_table('conversation_history')
    op.drop_index(op.f('ix_sessions_user_id'), table_name='sessions')
    op.drop_table('sessions')

    op.execute('DROP TYPE IF EXISTS messagesender')
    op.execute('DROP TYPE IF EXISTS sessionstatus')
