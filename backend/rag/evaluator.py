from typing import List, Dict

def grade_mcq(user_answer: str, correct_answer: str) -> bool:
    if not user_answer:
        return False
    # Accept "A" or "A. some text" — just compare first letter
    return user_answer.strip()[0].upper() == correct_answer.strip()[0].upper()

def grade_true_false(user_answer: str, correct_answer: str) -> bool:
    if not user_answer:
        return False
    return user_answer.strip().lower() == correct_answer.strip().lower()

def grade_short_answer(user_answer: str, keywords: List[str]) -> bool:
    if not user_answer or not keywords:
        return False
    answer_lower = user_answer.lower()
    hits = sum(1 for kw in keywords if kw.lower() in answer_lower)
    # Pass if student hits at least 50% of keywords
    return hits >= max(1, len(keywords) // 2)

def evaluate_answers(questions: List[Dict], answers: Dict[str, str]) -> Dict:
    results       = []
    topic_scores  = {}

    for q in questions:
        qid         = str(q["id"])
        user_answer = answers.get(qid, "")
        qtype       = q["type"]
        topic       = q.get("topic", "General")

        if qtype == "mcq":
            correct = grade_mcq(user_answer, q["answer"])
        elif qtype == "true_false":
            correct = grade_true_false(user_answer, q["answer"])
        elif qtype == "short_answer":
            correct = grade_short_answer(user_answer, q.get("keywords", []))
        else:
            correct = False

        results.append({
            "question_id"    : q["id"],
            "question_text"  : q["question"],
            "your_answer"    : user_answer or "Not answered",
            "correct_answer" : q["answer"],
            "is_correct"     : correct,
            "explanation"    : q.get("explanation", ""),
            "topic"          : topic
        })

        # Topic breakdown
        if topic not in topic_scores:
            topic_scores[topic] = {"correct": 0, "total": 0}
        topic_scores[topic]["total"]   += 1
        if correct:
            topic_scores[topic]["correct"] += 1

    total   = len(results)
    correct = sum(1 for r in results if r["is_correct"])
    pct     = round((correct / total) * 100, 1) if total > 0 else 0

    grade = (
        "A+" if pct >= 90 else
        "A"  if pct >= 80 else
        "B"  if pct >= 70 else
        "C"  if pct >= 60 else
        "D"
    )

    # Convert topic scores to percentages
    topic_breakdown = {
        topic: {
            "correct" : v["correct"],
            "total"   : v["total"],
            "percent" : round((v["correct"] / v["total"]) * 100, 1)
        }
        for topic, v in topic_scores.items()
    }

    return {
        "total_questions" : total,
        "correct"         : correct,
        "incorrect"       : total - correct,
        "score_percent"   : pct,
        "grade"           : grade,
        "results"         : results,
        "topic_breakdown" : topic_breakdown
    }