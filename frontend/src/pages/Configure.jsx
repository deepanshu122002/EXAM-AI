import { useState } from "react";
import { generateQuestions } from "../api/examApi";

const examTypes = [
  { value: "mcq",          label: "Multiple Choice", icon: "☑️",  desc: "4-option MCQ questions"     },
  { value: "true_false",   label: "True / False",    icon: "⚖️",  desc: "Statement evaluation"       },
  { value: "short_answer", label: "Short Answer",    icon: "✏️",  desc: "Brief written responses"    },
  { value: "mixed",        label: "Mixed",           icon: "🎲",  desc: "All types combined"         },
];

const difficulties = [
  { value: "easy",   label: "Easy",   stars: "⭐",     desc: "Recall & basic facts"       },
  { value: "medium", label: "Medium", stars: "⭐⭐",   desc: "Apply & analyse"            },
  { value: "hard",   label: "Hard",   stars: "⭐⭐⭐", desc: "Evaluate & synthesise"      },
];

const Configure = ({ sessionData, onExamReady }) => {
  const [examType,   setExamType]   = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [numQ,       setNumQ]       = useState(10);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");

  const handleGenerate = async () => {
    if (!examType || !difficulty) {
      setError("Please select exam type and difficulty.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await generateQuestions({
        session_id:    sessionData.session_id,
        exam_type:     examType,
        difficulty:    difficulty,
        num_questions: numQ,
      });
      onExamReady(data, { examType, difficulty, numQ });
    } catch (err) {
      setError(err.response?.data?.detail || "Generation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-1">Configure Your Exam</h1>
      <p className="text-gray-500 mb-2 text-sm">
        📄 <span className="font-medium">{sessionData.filename}</span>
        &nbsp;·&nbsp;{sessionData.total_chunks} chunks indexed
      </p>

      {/* Exam type */}
      <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide mt-6 mb-3">Exam Type</p>
      <div className="grid grid-cols-2 gap-3 mb-6">
        {examTypes.map((t) => (
          <div
            key={t.value}
            onClick={() => setExamType(t.value)}
            className={`border-2 rounded-xl p-4 cursor-pointer transition-all duration-150
              ${examType === t.value
                ? "border-indigo-500 bg-indigo-50"
                : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"}
            `}
          >
            <div className="text-2xl mb-1">{t.icon}</div>
            <div className={`font-medium ${examType === t.value ? "text-indigo-700" : "text-gray-800"}`}>
              {t.label}
            </div>
            <div className="text-xs text-gray-400 mt-0.5">{t.desc}</div>
          </div>
        ))}
      </div>

      {/* Difficulty */}
      <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Difficulty</p>
      <div className="grid grid-cols-3 gap-3 mb-6">
        {difficulties.map((d) => (
          <div
            key={d.value}
            onClick={() => setDifficulty(d.value)}
            className={`border-2 rounded-xl p-4 text-center cursor-pointer transition-all duration-150
              ${difficulty === d.value
                ? "border-indigo-500 bg-indigo-50"
                : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"}
            `}
          >
            <div className="text-lg mb-1">{d.stars}</div>
            <div className={`font-medium text-sm ${difficulty === d.value ? "text-indigo-700" : "text-gray-800"}`}>
              {d.label}
            </div>
            <div className="text-xs text-gray-400 mt-0.5">{d.desc}</div>
          </div>
        ))}
      </div>

      {/* Number of questions */}
      <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
        Number of Questions &nbsp;
        <span className="text-indigo-600 text-base normal-case font-bold">{numQ}</span>
      </p>
      <input
        type="range" min="5" max="30" step="5"
        value={numQ}
        onChange={(e) => setNumQ(Number(e.target.value))}
        className="w-full accent-indigo-600 mb-1"
      />
      <div className="flex justify-between text-xs text-gray-400 mb-6">
        <span>5</span><span>10</span><span>15</span><span>20</span><span>25</span><span>30</span>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {error}
        </div>
      )}

      <button
        onClick={handleGenerate}
        disabled={loading}
        className={`w-full py-3 rounded-xl font-semibold text-white transition-all duration-200
          ${!loading ? "bg-indigo-600 hover:bg-indigo-700" : "bg-indigo-300 cursor-not-allowed"}
        `}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
            Generating questions...
          </span>
        ) : "Generate Exam →"}
      </button>
    </div>
  );
};

export default Configure;