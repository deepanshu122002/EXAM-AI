import { useState } from "react";
import Navbar      from "./components/Navbar";
import ProgressBar from "./components/ProgressBar";
import Upload      from "./pages/Upload";
import Configure   from "./pages/Configure";
import Exam        from "./pages/Exam";
import Dashboard   from "./pages/Dashboard";
import AnswerChecker from "./pages/AnswerChecker";

export default function App() {
  const [mode,        setMode]        = useState("exam");  // "exam" | "checker"
  const [step,        setStep]        = useState(1);
  const [sessionData, setSessionData] = useState(null);
  const [examData,    setExamData]    = useState(null);
  const [examConfig,  setExamConfig]  = useState(null);
  const [result,      setResult]      = useState(null);

  const handleUploadSuccess = (data) => { setSessionData(data); setStep(2); };
  const handleExamReady     = (data, config) => { setExamData(data); setExamConfig(config); setStep(3); };
  const handleSubmit        = (res)  => { setResult(res); setStep(4); };
  const handleRetake        = () => {
    setStep(1);
    setSessionData(null);
    setExamData(null);
    setExamConfig(null);
    setResult(null);
  };

  const switchMode = (m) => {
    setMode(m);
    handleRetake();   // reset exam state when switching
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Mode toggle */}
      <div className="flex justify-center gap-2 pt-4">
        <button
          onClick={() => switchMode("exam")}
          className={`px-5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
            mode === "exam"
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
          }`}
        >
          Exam Generator
        </button>
        <button
          onClick={() => switchMode("checker")}
          className={`px-5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
            mode === "checker"
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
          }`}
        >
          Answer Checker
        </button>
      </div>

      {/* Only show progress bar in exam mode */}
      {mode === "exam" && <ProgressBar currentStep={step} />}

      <main className="pb-16">
        {mode === "checker" ? (
          <AnswerChecker />
        ) : (
          <>
            {step === 1 && <Upload onUploadSuccess={handleUploadSuccess} />}
            {step === 2 && <Configure sessionData={sessionData} onExamReady={handleExamReady} />}
            {step === 3 && (
              <Exam
                examData={examData}
                sessionId={sessionData.session_id}
                onSubmit={handleSubmit}
              />
            )}
            {step === 4 && (
              <Dashboard
                result={result}
                examConfig={examConfig}
                onRetake={handleRetake}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}