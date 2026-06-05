import anthropic
import base64
import json
from pathlib import Path

client = anthropic.Anthropic()

def evaluate_answers(image_path: str, questions_input: str) -> dict:
    """
    image_path: path to student's handwritten answer sheet
    questions_input: raw text of question paper or single question
    """
    image_data = Path(image_path).read_bytes()
    b64_image = base64.standard_b64encode(image_data).decode("utf-8")
    ext = Path(image_path).suffix.lower()
    media_type = "image/png" if ext == ".png" else "image/jpeg"

    prompt = f"""You are an exam evaluator. The image contains a student's handwritten answers.

QUESTIONS / ANSWER KEY PROVIDED:
{questions_input}

Steps:
1. Extract the student's handwritten answers from the image
2. Match each answer to the corresponding question
3. Evaluate correctness and assign marks fairly

Respond ONLY in this JSON format, no extra text:
{{
  "total_marks": <int>,
  "obtained_marks": <int>,
  "percentage": <float>,
  "questions": [
    {{
      "question_no": <int>,
      "question": "<question text>",
      "student_answer": "<extracted handwritten answer>",
      "marks_obtained": <int>,
      "max_marks": <int>,
      "status": "correct" | "partial" | "incorrect",
      "feedback": "<concise feedback>"
    }}
  ],
  "strengths": ["<topic or skill>"],
  "weaknesses": ["<topic or skill>"],
  "overall_feedback": "<2-3 sentence summary>"
}}"""

    response = client.messages.create(
        model="claude-opus-4-5",
        max_tokens=2000,
        messages=[{
            "role": "user",
            "content": [
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": media_type,
                        "data": b64_image
                    }
                },
                {"type": "text", "text": prompt}
            ]
        }]
    )

    raw = response.content[0].text.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)