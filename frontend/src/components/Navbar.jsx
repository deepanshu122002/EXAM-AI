const Navbar = () => {
  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="max-w-4xl mx-auto flex items-center gap-3">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
          <span className="text-white text-sm font-bold">AI</span>
        </div>
        <span className="text-lg font-semibold text-gray-800">ExamAI</span>
        <span className="text-sm text-gray-400 ml-2">
          Smart exam generator from your study material
        </span>
      </div>
    </nav>
  );
};

export default Navbar;