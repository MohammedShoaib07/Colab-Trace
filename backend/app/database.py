import os
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, declarative_base
from .config import S
os.makedirs(os.path.dirname(os.path.abspath(S.DATABASE_PATH)), exist_ok=True)
engine = create_engine(f"sqlite:///{S.DATABASE_PATH}", connect_args={"check_same_thread": False})
@event.listens_for(engine, "connect")
def _pragmas(c, _):
    cur = c.cursor(); cur.execute("PRAGMA journal_mode=WAL"); cur.execute("PRAGMA foreign_keys=ON"); cur.close()
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()
def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()
