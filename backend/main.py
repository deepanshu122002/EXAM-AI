from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import uuid, os, shutil, aiofiles
from dotenv import load_dotenv

from models import UploadResponse, ExamConfig
from database import init_db, get_db, ExamSession
from rag.chunker import process_pdf
from rag.embedder import embed_texts
from rag.vectorstore import store_chunks

from rag.question_gen import generate_questions
from rag.evaluator    import evaluate_answers
from models           import GenerateResponse, AnswerSubmit, ExamResult
from database         import ExamResultDB
import json, time

load_dotenv()

app = FastAPI(title="Exam AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR     = os.getenv("UPLOAD_DIR", "./uploads")
MAX_SIZE_MB    = int(os.getenv("MAX_FILE_SIZE_MB", 20))

@app.on_event("startup")
async def startup():
    init_db()
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    print("Database initialized.")

@app.get("/")
def root():
    return {"message": "Exam AI backend is running"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/upload", response_model=UploadResponse)
async def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Validate file type
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")

    # Validate file size
    contents = await file.read()
    if len(contents) > MAX_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail=f"File too large. Max {MAX_SIZE_MB}MB.")

    # Save PDF to disk
    session_id = str(uuid.uuid4())
    file_path  = os.path.join(UPLOAD_DIR, f"{session_id}.pdf")
    async with aiofiles.open(file_path, "wb") as f:
        await f.write(contents)

    # Process: chunk → embed → store in ChromaDB
    print(f"Processing PDF: {file.filename}")
    chunks     = process_pdf(file_path)
    texts      = [c["text"] for c in chunks]
    embeddings = embed_texts(texts)
    store_chunks(session_id, chunks, embeddings)

    # Save session to SQLite
    session = ExamSession(
        session_id   = session_id,
        filename     = file.filename,
        total_chunks = len(chunks)
    )
    db.add(session)
    db.commit()

    return UploadResponse(
        session_id   = session_id,
        filename     = file.filename,
        total_chunks = len(chunks),
        message      = f"PDF processed successfully into {len(chunks)} chunks."
    )

@app.get("/session/{session_id}")
def get_session(session_id: str, db: Session = Depends(get_db)):
    session = db.query(ExamSession).filter(ExamSession.session_id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return {
        "session_id"  : session.session_id,
        "filename"    : session.filename,
        "total_chunks": session.total_chunks,
        "created_at"  : session.created_at
    }
    
    # ─── In-memory store for active exam questions ────────────────────────────────
# (simple dict — good enough for development; replace with Redis in production)
active_exams: dict = {}

@app.post("/generate", response_model=GenerateResponse)
def generate(config: ExamConfig, db: Session = Depends(get_db)):

    # Verify session exists
    session = db.query(ExamSession).filter(
        ExamSession.session_id == config.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload your PDF first.")

    try:
        questions = generate_questions(
            session_id    = config.session_id,
            exam_type     = config.exam_type.value,
            difficulty    = config.difficulty.value,
            num_questions = config.num_questions
        )
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Question generation failed: {str(e)}")

    # Store questions in memory for evaluation later
    active_exams[config.session_id] = {
        "questions"  : questions,
        "exam_type"  : config.exam_type.value,
        "difficulty" : config.difficulty.value,
        "start_time" : time.time()
    }

    return GenerateResponse(
        session_id = config.session_id,
        questions  = questions,
        total      = len(questions)
    )


@app.post("/evaluate", response_model=ExamResult)
def evaluate(submission: AnswerSubmit, db: Session = Depends(get_db)):

    exam_data = active_exams.get(submission.session_id)
    if not exam_data:
        raise HTTPException(status_code=404, detail="Exam not found or already submitted.")

    questions    = exam_data["questions"]
    time_taken   = int(time.time() - exam_data["start_time"])

    scored       = evaluate_answers(questions, submission.answers)

    # Save result to SQLite
    result_db = ExamResultDB(
        session_id      = submission.session_id,
        exam_type       = exam_data["exam_type"],
        difficulty      = exam_data["difficulty"],
        total_questions = scored["total_questions"],
        correct         = scored["correct"],
        score_percent   = scored["score_percent"],
        grade           = scored["grade"],
        time_taken_secs = time_taken,
        results_json    = json.dumps(scored["results"])
    )
    db.add(result_db)
    db.commit()

    # Clean up memory
    del active_exams[submission.session_id]

    return ExamResult(
        session_id      = submission.session_id,
        time_taken_seconds = time_taken,
        **scored
    )


@app.get("/results/{session_id}")
def get_results(session_id: str, db: Session = Depends(get_db)):
    results = db.query(ExamResultDB).filter(
        ExamResultDB.session_id == session_id
    ).order_by(ExamResultDB.created_at.desc()).all()

    if not results:
        raise HTTPException(status_code=404, detail="No results found for this session.")

    return [
        {
            "exam_type"      : r.exam_type,
            "difficulty"     : r.difficulty,
            "score_percent"  : r.score_percent,
            "grade"          : r.grade,
            "total_questions": r.total_questions,
            "correct"        : r.correct,
            "time_taken_secs": r.time_taken_secs,
            "created_at"     : r.created_at,
            "results"        : json.loads(r.results_json)
        }
        for r in results
    ]