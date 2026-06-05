from sqlalchemy import create_engine, Column, String, Integer, Float, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import json

DATABASE_URL = "sqlite:///./exam_ai.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class ExamSession(Base):
    __tablename__ = "exam_sessions"

    session_id     = Column(String, primary_key=True)
    filename       = Column(String)
    total_chunks   = Column(Integer)
    created_at     = Column(DateTime, default=datetime.utcnow)

class ExamResultDB(Base):
    __tablename__ = "exam_results"

    id              = Column(Integer, primary_key=True, autoincrement=True)
    session_id      = Column(String)
    exam_type       = Column(String)
    difficulty      = Column(String)
    total_questions = Column(Integer)
    correct         = Column(Integer)
    score_percent   = Column(Float)
    grade           = Column(String)
    time_taken_secs = Column(Integer)
    results_json    = Column(Text)   # full results stored as JSON string
    created_at      = Column(DateTime, default=datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
        