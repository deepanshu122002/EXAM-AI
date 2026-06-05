const steps = ["Upload", "Configure", "Exam", "Results"];

const ProgressBar = ({ currentStep }) => {
  return (
    <div className="w-full max-w-4xl mx-auto px-6 py-6">
      <div className="flex items-center justify-between relative">

        {/* connecting line */}
        <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 z-0" />
        <div
          className="absolute top-4 left-0 h-0.5 bg-indigo-500 z-0 transition-all duration-500"
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((step, index) => {
          const stepNum  = index + 1;
          const isDone   = stepNum < currentStep;
          const isActive = stepNum === currentStep;

          return (
            <div key={step} className="flex flex-col items-center z-10">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2 transition-all duration-300
                  ${isDone   ? "bg-indigo-600 border-indigo-600 text-white"   : ""}
                  ${isActive ? "bg-white border-indigo-600 text-indigo-600"   : ""}
                  ${!isDone && !isActive ? "bg-white border-gray-300 text-gray-400" : ""}
                `}
              >
                {isDone ? "✓" : stepNum}
              </div>
              <span
                className={`mt-2 text-xs font-medium
                  ${isActive ? "text-indigo-600" : isDone ? "text-gray-600" : "text-gray-400"}
                `}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProgressBar;