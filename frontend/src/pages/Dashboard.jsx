const gradeColor = {
  "A+": "text-green-700  bg-green-100",
  "A" : "text-green-700  bg-green-100",
  "B" : "text-amber-700  bg-amber-100",
  "C" : "text-orange-700 bg-orange-100",
  "D" : "text-red-700    bg-red-100",
};

const Dashboard = ({ result, examConfig, onRetake }) => {
  const { score_percent, grade, correct, incorrect,
          total_questions, time_taken_seconds,
          results, topic_breakdown } = result;

  const mins = Math.floor(time_taken_seconds / 60);
  const secs = time_taken_seconds % 60;

  return (
    <div className="max-w-2xl mx-auto px-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Exam Results</h1>

      {/* Score card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm mb-4 flex items-center gap-6">
        <div className="relative w-24 h-24 flex-shrink-0">
          <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3"/>
            <circle
              cx="18" cy="18" r="15.9" fill="none"
              stroke={score_percent >= 70 ? "#22c55e" : score_percent >= 50 ? "#f59e0b" : "#ef4444"}
              strokeWidth="3" strokeLinecap="round"
              strokeDasharray={`${score_percent} 100`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-gray-800">{score_percent}%</span>
          </div>
        </div>

        <div>
          <span className={`inline-block text-2xl font-bold px-4 py-1 rounded-xl mb-2 ${gradeColor[grade] || "text-gray-700 bg-gray-100"}`}>
            Grade: {grade}
          </span>
          <p className="text-gray-500 text-sm">
            {examConfig?.difficulty?.toUpperCase()} · {examConfig?.examType?.replace("_"," ").toUpperCase()} · {total_questions} questions
          </p>
          <p className="text-gray-400 text-sm mt-1">⏱ {mins}m {secs}s</p>
        </div>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-green-700">{correct}</div>
          <div className="text-xs text-green-600 mt-1">Correct</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-700">{incorrect}</div>
          <div className="text-xs text-red-600 mt-1">Incorrect</div>
        </div>
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-indigo-700">{total_questions}</div>
          <div className="text-xs text-indigo-600 mt-1">Total</div>
        </div>
      </div>

      {/* Topic breakdown */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm mb-4">
        <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-4">
          Performance by Topic
        </h2>
        {Object.entries(topic_breakdown).map(([topic, val]) => (
          <div key={topic} className="mb-3">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-700 font-medium">{topic}</span>
              <span className="text-gray-500">{val.correct}/{val.total} · {val.percent}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500
                  ${val.percent >= 70 ? "bg-green-500" : val.percent >= 50 ? "bg-amber-500" : "bg-red-400"}
                `}
                style={{ width: `${val.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Answer review */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm mb-6 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Answer Review</h2>
        </div>
        {results.map((r) => (
          <div key={r.question_id} className="flex gap-3 px-5 py-4 border-b border-gray-50 last:border-0">
            <span className="text-lg mt-0.5">{r.is_correct ? "✅" : "❌"}</span>
            <div className="flex-1">
              <p className="text-xs text-gray-400 mb-1">Q{r.question_id} · {r.topic}</p>
              <p className="text-sm text-gray-800 font-medium">{r.question_text}</p>
              {!r.is_correct && (
                <p className="text-xs text-red-500 mt-1">
                  Your answer: <span className="font-medium">{r.your_answer}</span>
                  &nbsp;· Correct: <span className="font-medium">{r.correct_answer}</span>
                </p>
              )}
              <p className="text-xs text-gray-400 mt-1 italic">{r.explanation}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onRetake}
          className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:border-gray-300 transition-all"
        >
          🔄 Retake
        </button>
        <button
          onClick={() => window.print()}
          className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-all"
        >
          🖨️ Print Results
        </button>
      </div>
    </div>
  );
};

export default Dashboard;