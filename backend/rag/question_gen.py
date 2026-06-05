import os
import json
import re
from typing import List
from dotenv import load_dotenv

from rag.embedder import embed_query
from rag.vectorstore import retrieve_similar

load_dotenv()

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "groq")
LLM_MODEL    = os.getenv("LLM_MODEL", "llama3-8b-8192")

# ─── LLM Client ───────────────────────────────────────────────────────────────

def get_llm_client():
    if LLM_PROVIDER == "groq":
        from groq import Groq
        return Groq(api_key=os.getenv("GROQ_API_KEY"))
    elif LLM_PROVIDER == "openai":
        from openai import OpenAI
        return OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    elif LLM_PROVIDER == "anthropic":
        import anthropic
        return anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    else:
        raise ValueError(f"Unknown LLM provider: {LLM_PROVIDER}")

def call_llm(prompt: str) -> str:
    client = get_llm_client()

    if LLM_PROVIDER in ("groq", "openai"):
        response = client.chat.completions.create(
            model=LLM_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert exam question generator. "
                        "You always respond with valid JSON only. "
                        "No markdown, no explanation, no extra text — pure JSON."
                    )
                },
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=4000,
        )
        return response.choices[0].message.content

    elif LLM_PROVIDER == "anthropic":
        response = client.messages.create(
            model=LLM_MODEL,
            max_tokens=4000,
            system=(
                "You are an expert exam question generator. "
                "You always respond with valid JSON only. "
                "No markdown, no explanation, no extra text — pure JSON."
            ),
            messages=[{"role": "user", "content": prompt}]
        )
        return response.content[0].text

# ─── Prompt Builder ───────────────────────────────────────────────────────────

def build_prompt(
    context_chunks: List[str],
    exam_type: str,
    difficulty: str,
    num_questions: int
) -> str:

    context = "\n\n---\n\n".join(context_chunks)

    difficulty_guide = {
        "easy":   "Focus on direct recall, definitions, and basic facts from the text.",
        "medium": "Focus on application, comparison, and understanding of concepts.",
        "hard":   "Focus on analysis, evaluation, inference, and synthesis of ideas."
    }

    type_instructions = {
        "mcq": f"""Generate {num_questions} multiple choice questions.
Each question must have exactly 4 options (A, B, C, D).
Return a JSON array where each object has:
- "id": number
- "type": "mcq"
- "topic": short topic name (2-4 words)
- "question": the question text
- "options": [{{"key": "A", "text": "..."}}, {{"key": "B", "text": "..."}}, ...]
- "answer": the correct key, e.g. "A"
- "explanation": one sentence explaining why""",

        "true_false": f"""Generate {num_questions} true/false questions.
Each question is a statement the student must evaluate.
Return a JSON array where each object has:
- "id": number
- "type": "true_false"
- "topic": short topic name (2-4 words)
- "question": the statement
- "answer": "True" or "False"
- "explanation": one sentence explaining why""",

        "short_answer": f"""Generate {num_questions} short answer questions.
Return a JSON array where each object has:
- "id": number
- "type": "short_answer"
- "topic": short topic name (2-4 words)
- "question": the question
- "answer": model answer in 1-2 sentences
- "keywords": list of 3-5 key terms that must appear in a correct answer
- "explanation": brief explanation""",

        "mixed": f"""Generate {num_questions} questions mixing MCQ, true/false, and short answer evenly.
Return a JSON array where each object has the fields matching its type:
- MCQ: id, type="mcq", topic, question, options, answer, explanation
- True/False: id, type="true_false", topic, question, answer ("True"/"False"), explanation
- Short answer: id, type="short_answer", topic, question, answer, keywords, explanation"""
    }

    prompt = f"""You are generating exam questions based ONLY on the study material provided below.
Do NOT use outside knowledge. Every question must be answerable from the context.

DIFFICULTY: {difficulty.upper()} — {difficulty_guide[difficulty]}

STUDY MATERIAL:
{context}

TASK:
{type_instructions[exam_type]}

IMPORTANT:
- Base every question strictly on the study material above
- Do NOT repeat similar questions
- Return ONLY a valid JSON array, nothing else
- No markdown code blocks, no explanation text"""

    return prompt

# ─── Main Generator ───────────────────────────────────────────────────────────

def parse_llm_response(raw: str) -> list:
    # Strip markdown code blocks if present
    raw = raw.strip()
    raw = re.sub(r"^```json\s*", "", raw)
    raw = re.sub(r"^```\s*",     "", raw)
    raw = re.sub(r"\s*```$",     "", raw)
    raw = raw.strip()

    try:
        return json.loads(raw)
    except json.JSONDecodeError as e:
        # Try to extract JSON array from anywhere in the string
        match = re.search(r'\[.*\]', raw, re.DOTALL)
        if match:
            return json.loads(match.group())
        raise ValueError(f"Could not parse LLM response as JSON: {e}\nRaw: {raw[:300]}")

def generate_questions(
    session_id:    str,
    exam_type:     str,
    difficulty:    str,
    num_questions: int
) -> list:

    # Step 1 — build a retrieval query based on exam config
    retrieval_query = (
        f"key concepts definitions topics for {difficulty} level "
        f"{exam_type.replace('_', ' ')} exam questions"
    )

    # Step 2 — embed the query
    query_embedding = embed_query(retrieval_query)

    # Step 3 — retrieve top relevant chunks from ChromaDB
    top_k = min(num_questions * 2, 20)   # get more chunks than questions
    chunks = retrieve_similar(session_id, query_embedding, top_k=top_k)

    if not chunks:
        raise ValueError("No content found for this session. Please re-upload your PDF.")

    # Step 4 — build prompt and call LLM
    prompt    = build_prompt(chunks, exam_type, difficulty, num_questions)
    raw_resp  = call_llm(prompt)

    # Step 5 — parse and validate response
    questions = parse_llm_response(raw_resp)

    # Ensure IDs are sequential
    for i, q in enumerate(questions):
        q["id"] = i + 1

    return questions