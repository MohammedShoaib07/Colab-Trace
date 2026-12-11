import datetime as dt
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint, Float, JSON, Boolean
from .database import Base
now = lambda: dt.datetime.utcnow()
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True); github_id = Column(Integer, unique=True, index=True)
    username = Column(String); name = Column(String); email = Column(String); avatar_url = Column(String)
    college = Column(String); department = Column(String); semester = Column(String)
    token_enc = Column(Text); created_at = Column(DateTime, default=now); last_login = Column(DateTime, default=now)
class Team(Base):
    __tablename__ = "teams"
    id = Column(Integer, primary_key=True); name = Column(String, nullable=False); description = Column(Text)
    category = Column(String); invite_code = Column(String, unique=True, index=True); created_at = Column(DateTime, default=now)
class TeamMember(Base):
    __tablename__ = "team_members"
    __table_args__ = (UniqueConstraint("team_id", "user_id"),)
    id = Column(Integer, primary_key=True); team_id = Column(ForeignKey("teams.id"), index=True); user_id = Column(ForeignKey("users.id"), index=True)
    role = Column(String, default="member")  # leader | member | reviewer
    joined_at = Column(DateTime, default=now)
class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True); team_id = Column(ForeignKey("teams.id"), index=True); title = Column(String, nullable=False)
    description = Column(Text); tech_stack = Column(String); start_date = Column(DateTime); deadline = Column(DateTime)
    status = Column(String, default="Planning")
class Repository(Base):
    __tablename__ = "repositories"
    id = Column(Integer, primary_key=True); project_id = Column(ForeignKey("projects.id"), unique=True)
    owner = Column(String); name = Column(String); description = Column(Text); default_branch = Column(String)
    private = Column(Boolean, default=False); sync_status = Column(String, default="never"); last_synced = Column(DateTime)
    last_error = Column(Text)
class Activity(Base):
    __tablename__ = "activities"
    __table_args__ = (UniqueConstraint("repo_id", "kind", "external_id"),)  # idempotent sync
    id = Column(Integer, primary_key=True); repo_id = Column(ForeignKey("repositories.id"), index=True)
    kind = Column(String); external_id = Column(String); author_github_id = Column(Integer, index=True)
    author_login = Column(String); user_id = Column(ForeignKey("users.id"), nullable=True)  # null = unresolved identity
    occurred_at = Column(DateTime, index=True); meta = Column(JSON)
class Task(Base):
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True); project_id = Column(ForeignKey("projects.id"), index=True)
    title = Column(String, nullable=False); description = Column(Text); assignee_id = Column(ForeignKey("users.id"))
    priority = Column(String, default="Medium"); status = Column(String, default="To Do")
    deadline = Column(DateTime); created_at = Column(DateTime, default=now); completed_at = Column(DateTime)
class TaskHistory(Base):
    __tablename__ = "task_history"
    id = Column(Integer, primary_key=True); task_id = Column(ForeignKey("tasks.id"), index=True); actor_id = Column(ForeignKey("users.id"))
    action = Column(String); old = Column(String); new = Column(String); at = Column(DateTime, default=now)
class AnomalyReport(Base):
    __tablename__ = "anomalies"
    id = Column(Integer, primary_key=True); project_id = Column(ForeignKey("projects.id"), index=True); user_id = Column(ForeignKey("users.id"))
    category = Column(String); window = Column(String); score = Column(Float); method = Column(String)
    evidence = Column(JSON); explanation = Column(Text); follow_up = Column(Text)
    status = Column(String, default="New"); reviewer_note = Column(Text); detected_at = Column(DateTime, default=now)
class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True); user_id = Column(ForeignKey("users.id"), index=True)
    kind = Column(String); message = Column(Text); link = Column(String)
    read = Column(Boolean, default=False); created_at = Column(DateTime, default=now)
class Contribution(Base):
    """Manual non-GitHub contributions: design, research, meetings, peer help, docs etc."""
    __tablename__ = "contributions"
    id = Column(Integer, primary_key=True); project_id = Column(ForeignKey("projects.id"), index=True)
    user_id = Column(ForeignKey("users.id"), index=True)
    category = Column(String)  # design | research | meeting | docs | peer_help | other
    title = Column(String, nullable=False); description = Column(Text)
    hours = Column(Float, default=0)  # self-reported hours
    verified = Column(Boolean, default=False)  # leader can verify
    verified_by = Column(ForeignKey("users.id"), nullable=True)
    occurred_on = Column(DateTime, default=now); created_at = Column(DateTime, default=now)
class PRDetail(Base):
    """Stores additions/deletions per PR for code complexity signal."""
    __tablename__ = "pr_details"
    id = Column(Integer, primary_key=True); repo_id = Column(ForeignKey("repositories.id"), index=True)
    pr_number = Column(Integer); author_login = Column(String); user_id = Column(ForeignKey("users.id"), nullable=True)
    additions = Column(Integer, default=0); deletions = Column(Integer, default=0); changed_files = Column(Integer, default=0)
    title = Column(String); merged_at = Column(DateTime); created_at = Column(DateTime)
