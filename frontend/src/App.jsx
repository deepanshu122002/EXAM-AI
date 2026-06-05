import { useState } from "react";
import Navbar      from "./components/Navbar";
import ProgressBar from "./components/ProgressBar";
import Upload      from "./pages/Upload";
import Configure   from "./pages/Configure";
import Exam        from "./pages/Exam";
import Dashboard   from "./pages/Dashboard";

export default function App() {
  const [step,        setStep]        = useState(1);
  const [sessionData, setSessionData] = useState(null);
  const [examData,    setExamData]    = useState(null);
  const [examConfig,  setExamConfig]  = useState(null);
  const [result,      setResult]      = useState(null);

  const handleUploadSuccess = (data) => {
    setSessionData(data);
    setStep(2);
  };

  const handleExamReady = (data, config) => {
    setExamData(data);
    setExamConfig(config);
    setStep(3);
  };

  const handleSubmit = (res) => {
    setResult(res);
    setStep(4);
  };

  const handleRetake = () => {
    setStep(1);
    setSessionData(null);
    setExamData(null);
    setExamConfig(null);
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <ProgressBar currentStep={step} />

      <main className="pb-16">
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
      </main>
    </div>
  );
}