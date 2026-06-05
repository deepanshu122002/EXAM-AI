from pydantic import BaseModel
from typing import Optional, List
from enum import Enum

class ExamType(str, Enum):
    mcq = "mcq"
    true_false = "true_false"
    short_answer = "short_answer"
    mixed = "mixed"

class DifficultyLevel(str, Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"

class UploadResponse(BaseModel):
    session_id: str
    filename: str
    total_chunks: int
    message: str

class ExamConfig(BaseModel):
    session_id: str
    exam_type: ExamType
    difficulty: DifficultyLevel
    num_questions: int

class Option(BaseModel):
    key: str
    text: str

class Question(BaseModel):
    id: int
    type: ExamType
    topic: str
    question: str
    options: Optional[List[Option]] = None
    answer: str
    explanation: str
    keywords: Optional[List[str]] = None

class GenerateResponse(BaseModel):
    session_id: str
    questions: List[Question]
    total: int

class AnswerSubmit(BaseModel):
    session_id: str
    answers: dict  # { "1": "A", "2": "True", "3": "some text" }

class QuestionResult(BaseModel):
    question_id: int
    question_text: str
    your_answer: str
    correct_answer: str
    is_correct: bool
    explanation: str
    topic: str

class ExamResult(BaseModel):
    session_id: str
    total_questions: int
    correct: int
    incorrect: int
    score_percent: float
    grade: str
    time_taken_seconds: int
    results: List[QuestionResult]
    topic_breakdown: dict