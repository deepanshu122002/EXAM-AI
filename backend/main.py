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
import base64
from fastapi import UploadFile, File, Form
from rag.llm_client import get_llm_client, LLM_PROVIDER
import re
import traceback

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
    
@app.post("/check-answers")
async def check_answers(
    answer_sheet: UploadFile = File(...),
    questions: str = Form(...)
):
    try:
        # Read the uploaded file
        contents = await answer_sheet.read()
        filename = answer_sheet.filename.lower()

        if filename.endswith(".pdf"):
            media_type = "application/pdf"
        elif filename.endswith(".png"):
            media_type = "image/png"
        else:
            media_type = "image/jpeg"

        # Convert to base64
        b64 = base64.standard_b64encode(contents).decode("utf-8")

        prompt = f"""You are an expert teacher evaluating a student's handwritten answer sheet.

The questions are:
{questions}

Look at the handwritten answer sheet image provided and:
1. Extract what the student has written for each question
2. Evaluate each answer
3. Assign marks fairly

Return ONLY a valid JSON object in this exact format (no markdown, no extra text):
{{
  "total_marks": <sum of all max marks>,
  "obtained_marks": <sum of marks student got>,
  "percentage": <percentage as float>,
  "overall_feedback": "<2 sentence overall feedback>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "questions": [
    {{
      "question_no": 1,
      "question": "<question text>",
      "max_marks": <marks from question>,
      "marks_obtained": <marks awarded>,
      "status": "correct",
      "student_answer": "<what student wrote>",
      "feedback": "<specific feedback for this answer>"
    }}
  ]
}}

status must be exactly one of: correct, partial, incorrect"""

        client = get_llm_client()

        if LLM_PROVIDER == "groq":
            response = client.chat.completions.create(
                model="meta-llama/llama-4-scout-17b-16e-instruct",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:{media_type};base64,{b64}"
                                }
                            },
                            {
                                "type": "text",
                                "text": prompt
                            }
                        ]
                    }
                ],
                max_tokens=2000,
                temperature=0.3
            )
            raw = response.choices[0].message.content

        elif LLM_PROVIDER == "anthropic":
            response = client.messages.create(
                model="claude-sonnet-4-6",
                max_tokens=2000,
                messages=[{
                    "role": "user",
                    "content": [
                        {
                            "type": "image",
                            "source": {
                                "type": "base64",
                                "media_type": media_type,
                                "data": b64
                            }
                        },
                        {"type": "text", "text": prompt}
                    ]
                }]
            )
            raw = response.content[0].text

        else:
            raise ValueError(f"Provider '{LLM_PROVIDER}' does not support vision.")

        # Clean and parse JSON
        raw = raw.strip()
        raw = re.sub(r"^```json\s*", "", raw)
        raw = re.sub(r"^```\s*",     "", raw)
        raw = re.sub(r"\s*```$",     "", raw)
        raw = raw.strip()

        print("LLM RAW RESPONSE:", raw[:500])  # debug log

        return json.loads(raw)

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {str(e)}")