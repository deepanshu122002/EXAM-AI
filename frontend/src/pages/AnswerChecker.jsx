import { useState } from "react";
import axios from "axios";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer } from "recharts";

const STATUS_COLOR = {
  correct: "#22c55e",
  partial: "#f59e0b",
  incorrect: "#ef4444",
};

export default function AnswerChecker() {
  const [questions, setQuestions] = useState("");
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!file || !questions.trim()) {
      setError("Please upload your answer sheet and enter the questions.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const form = new FormData();
      for (let pair of form.entries()) {
  console.log(pair[0], pair[1]);
}
      form.append("answer_sheet", file);
      form.append("questions", questions);
      const { data } = await axios.post("http://localhost:8000/check-answers", form);
      setResult(data);
      console.log('data: ', data);
    } catch (e) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setFile(null);
    setQuestions("");
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Answer Checker</h1>
        <p className="text-gray-500 text-sm mt-1">
          Upload your handwritten answer sheet and paste the questions — get instant feedback.
        </p>
      </div>

      {!result ? (
        <div className="space-y-4">
          {/* Questions input */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Questions / Answer Key
            </label>
            <textarea
              rows={6}
              placeholder={`Paste your questions here. Examples:\n\nQ1. What is photosynthesis? (5 marks)\nQ2. Explain Newton's second law. (5 marks)\n\nOr just a single question works too.`}
              value={questions}
              onChange={(e) => setQuestions(e.target.value)}
              className="w-full border rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* File upload */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Your Handwritten Answer Sheet
            </label>
            <div className="border-2 border-dashed rounded-lg p-6 text-center">
              {file ? (
                <div className="text-sm text-gray-700">
                  <span className="font-medium">{file.name}</span>
                  <button
                    onClick={() => setFile(null)}
                    className="ml-3 text-red-500 text-xs underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-gray-400 text-sm mb-2">
                    JPG, PNG, or PDF of your handwritten answers
                  </p>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setFile(e.target.files[0])}
                    className="text-sm"
                  />
                </>
              )}
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium disabled:opacity-50"
          >
            {loading ? "Evaluating your answers..." : "Check My Answers"}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Score card */}
          <div className="bg-white border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-4xl font-bold">
                  {result.obtained_marks}
                  <span className="text-gray-400 text-2xl">/{result.total_marks}</span>
                </p>
                <p className="text-gray-500 mt-1">{result.percentage.toFixed(1)}%</p>
              </div>
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-white text-xl font-bold"
                style={{
                  background:
                    result.percentage >= 75
                      ? "#22c55e"
                      : result.percentage >= 50
                      ? "#f59e0b"
                      : "#ef4444",
                }}
              >
                {result.percentage >= 75 ? "A" : result.percentage >= 50 ? "B" : "C"}
              </div>
            </div>
            <p className="mt-4 text-gray-700 text-sm">{result.overall_feedback}</p>
          </div>

          {/* Bar chart */}
          <div className="bg-white border rounded-xl p-4">
            <h2 className="font-semibold mb-3 text-sm">Marks per Question</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={result.questions}>
                <XAxis dataKey="question_no" tickFormatter={(v) => `Q${v}`} />
                <YAxis allowDecimals={false} />
                <Tooltip
                  formatter={(val, _, props) => [
                    `${val}/${props.payload.max_marks}`,
                    "Marks",
                  ]}
                />
                <Bar dataKey="marks_obtained" radius={[4, 4, 0, 0]}>
                  {result.questions.map((q, i) => (
                    <Cell key={i} fill={STATUS_COLOR[q.status]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Per question breakdown */}
          <div className="space-y-3">
            {result.questions.map((q) => (
              <div
                key={q.question_no}
                className="bg-white border rounded-xl p-4 border-l-4"
                style={{ borderLeftColor: STATUS_COLOR[q.status] }}
              >
                <div className="flex justify-between items-start">
                  <span className="font-medium text-sm">Q{q.question_no}</span>
                  <span className="text-sm font-semibold">
                    {q.marks_obtained}/{q.max_marks}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{q.question}</p>
                <p className="text-sm mt-1 italic text-gray-600">
                  Your answer: "{q.student_answer}"
                </p>
                <p className="text-sm mt-1 text-gray-700">{q.feedback}</p>
              </div>
            ))}
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-50 border border-green-100 rounded-xl p-4">
              <h3 className="font-semibold text-green-700 text-sm mb-2">Strengths</h3>
              <ul className="space-y-1 text-sm text-green-800">
                {result.strengths.map((s) => (
                  <li key={s}>✓ {s}</li>
                ))}
              </ul>
            </div>
            <div className="bg-red-50 border border-red-100 rounded-xl p-4">
              <h3 className="font-semibold text-red-700 text-sm mb-2">Needs Work</h3>
              <ul className="space-y-1 text-sm text-red-800">
                {result.weaknesses.map((w) => (
                  <li key={w}>✗ {w}</li>
                ))}
              </ul>
            </div>
          </div>

          <button
            onClick={reset}
            className="w-full border border-gray-300 py-2.5 rounded-lg text-sm hover:bg-gray-50"
          >
            Check Another Paper
          </button>
        </div>
      )}
    </div>
  );
}