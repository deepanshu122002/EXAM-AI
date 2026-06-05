import { useState } from "react";
import { evaluateAnswers } from "../api/examApi";

const Exam = ({ examData, sessionId, onSubmit }) => {
  const questions              = examData.questions;
  const [current, setCurrent]  = useState(0);
  const [answers, setAnswers]  = useState({});
  const [loading, setLoading]  = useState(false);
  const [error, setError]      = useState("");

  const q   = questions[current];
  const pct = Math.round(((current + 1) / questions.length) * 100);

  const setAnswer = (val) => setAnswers((prev) => ({ ...prev, [q.id]: val }));

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await evaluateAnswers(sessionId, answers);
      onSubmit(result);
    } catch (err) {
      setError(err.response?.data?.detail || "Submission failed.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6">

      {/* Progress */}
      <div className="flex items-center gap-3 mb-6">
        <span className="text-sm text-gray-500 whitespace-nowrap">
          {current + 1} / {questions.length}
        </span>
        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-2 bg-indigo-500 rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-sm font-medium text-indigo-600">{pct}%</span>
      </div>

      {/* Question card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm mb-4">

        {/* Type tag */}
        <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full mb-4
          ${q.type === "mcq"          ? "bg-indigo-100 text-indigo-700" : ""}
          ${q.type === "true_false"   ? "bg-green-100  text-green-700"  : ""}
          ${q.type === "short_answer" ? "bg-amber-100  text-amber-700"  : ""}
        `}>
          {q.type === "mcq"          ? "Multiple Choice" : ""}
          {q.type === "true_false"   ? "True / False"    : ""}
          {q.type === "short_answer" ? "Short Answer"    : ""}
        </span>

        <p className="text-gray-800 text-base font-medium leading-relaxed mb-5">
          {q.question}
        </p>

        {/* MCQ options */}
        {q.type === "mcq" && (
          <div className="flex flex-col gap-2">
            {q.options.map((opt) => (
              <div
                key={opt.key}
                onClick={() => setAnswer(opt.key)}
                className={`flex items-center gap-3 border-2 rounded-xl px-4 py-3 cursor-pointer transition-all
                  ${answers[q.id] === opt.key
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50 text-gray-700"}
                `}
              >
                <span className="font-bold w-5">{opt.key}</span>
                <span className="text-sm">{opt.text}</span>
              </div>
            ))}
          </div>
        )}

        {/* True / False */}
        {q.type === "true_false" && (
          <div className="flex gap-4">
            {["True", "False"].map((val) => (
              <button
                key={val}
                onClick={() => setAnswer(val)}
                className={`flex-1 py-3 rounded-xl border-2 font-semibold transition-all
                  ${answers[q.id] === val
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 hover:border-indigo-300 text-gray-700"}
                `}
              >
                {val === "True" ? "✅ True" : "❌ False"}
              </button>
            ))}
          </div>
        )}

        {/* Short answer */}
        {q.type === "short_answer" && (
          <textarea
            rows={4}
            placeholder="Type your answer here..."
            value={answers[q.id] || ""}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 focus:outline-none focus:border-indigo-400 resize-none"
          />
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => setCurrent((c) => c - 1)}
          disabled={current === 0}
          className="px-5 py-2.5 rounded-xl border-2 border-gray-200 text-gray-600 font-medium
            hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          ← Prev
        </button>

        {current < questions.length - 1 ? (
          <button
            onClick={() => setCurrent((c) => c + 1)}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-all"
          >
            Next →
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading}
            className={`px-6 py-2.5 rounded-xl font-semibold text-white transition-all
              ${!loading ? "bg-green-600 hover:bg-green-700" : "bg-green-300 cursor-not-allowed"}
            `}
          >
            {loading ? "Submitting..." : "Submit Exam 🎯"}
          </button>
        )}
      </div>
    </div>
  );
};

export default Exam;