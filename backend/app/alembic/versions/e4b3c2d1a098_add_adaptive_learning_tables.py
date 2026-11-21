"""Add adaptive learning tables and session fields

Revision ID: e4b3c2d1a098
Revises: c8f2a1b94d10
Create Date: 2026-10-27 18:30:00.000000

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel.sql.sqltypes

# revision identifiers, used by Alembic.
revision = 'e4b3c2d1a098'
down_revision = 'c8f2a1b94d10'
branch_labels = None
depends_on = None


def upgrade():
    # 1. Add technology and ended_at to sessions
    op.add_column(
        'sessions',
        sa.Column('technology', sqlmodel.sql.sqltypes.AutoString(length=50), nullable=False, server_default='python')
    )
    op.add_column(
        'sessions',
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True)
    )

    # 2. Create user_skill_profiles
    op.create_table(
        'user_skill_profiles',
        sa.Column('technology', sqlmodel.sql.sqltypes.AutoString(length=50), nullable=False),
        sa.Column('skill_score', sa.Float(), nullable=False, server_default='1.0'),
        sa.Column('total_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_user_skill_profiles_user_id'), 'user_skill_profiles', ['user_id'], unique=False)
    op.create_index(op.f('ix_user_skill_profiles_technology'), 'user_skill_profiles', ['technology'], unique=False)

    # 3. Create exercise_attempts
    op.create_table(
        'exercise_attempts',
        sa.Column('prompt', sa.Text(), nullable=False),
        sa.Column('difficulty_level', sa.Float(), nullable=False, server_default='1.0'),
        sa.Column('user_code', sa.Text(), nullable=True),
        sa.Column('passed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('time_taken_seconds', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('session_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['session_id'], ['sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_exercise_attempts_session_id'), 'exercise_attempts', ['session_id'], unique=False)

    # 4. Create identified_flaws
    op.create_table(
        'identified_flaws',
        sa.Column('technology', sqlmodel.sql.sqltypes.AutoString(length=50), nullable=False),
        sa.Column('category', sqlmodel.sql.sqltypes.AutoString(length=100), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('resolved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_identified_flaws_user_id'), 'identified_flaws', ['user_id'], unique=False)
    op.create_index(op.f('ix_identified_flaws_technology'), 'identified_flaws', ['technology'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_identified_flaws_technology'), table_name='identified_flaws')
    op.drop_index(op.f('ix_identified_flaws_user_id'), table_name='identified_flaws')
    op.drop_table('identified_flaws')

    op.drop_index(op.f('ix_exercise_attempts_session_id'), table_name='exercise_attempts')
    op.drop_table('exercise_attempts')

    op.drop_index(op.f('ix_user_skill_profiles_technology'), table_name='user_skill_profiles')
    op.drop_index(op.f('ix_user_skill_profiles_user_id'), table_name='user_skill_profiles')
    op.drop_table('user_skill_profiles')

    op.drop_column('sessions', 'ended_at')
    op.drop_column('sessions', 'technology')
