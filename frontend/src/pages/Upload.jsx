import { useState, useRef } from "react";
import { uploadPDF } from "../api/examApi";

const Upload = ({ onUploadSuccess }) => {
  const [dragging, setDragging]   = useState(false);
  const [file, setFile]           = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const inputRef                  = useRef();

  const handleFile = (f) => {
    if (!f) return;
    if (f.type !== "application/pdf") {
      setError("Only PDF files are allowed.");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError("File too large. Max 20MB.");
      return;
    }
    setError("");
    setFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const data = await uploadPDF(file);
      onUploadSuccess(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Upload Study Material</h1>
      <p className="text-gray-500 mb-8">Upload your PDF and we'll generate exam questions from it.</p>

      {/* Drop zone */}
      <div
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all duration-200
          ${dragging       ? "border-indigo-500 bg-indigo-50"  : ""}
          ${file           ? "border-green-400 bg-green-50"    : ""}
          ${!file&&!dragging ? "border-gray-300 hover:border-indigo-400 hover:bg-gray-50" : ""}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />

        {file ? (
          <>
            <div className="text-4xl mb-3">📄</div>
            <p className="text-green-700 font-medium">{file.name}</p>
            <p className="text-green-500 text-sm mt-1">
              {(file.size / 1024 / 1024).toFixed(2)} MB · Ready to upload
            </p>
          </>
        ) : (
          <>
            <div className="text-4xl mb-3">☁️</div>
            <p className="text-gray-600 font-medium">Drop your PDF here</p>
            <p className="text-gray-400 text-sm mt-1">or click to browse · Max 20MB</p>
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {error}
        </div>
      )}

      {/* Upload button */}
      <button
        onClick={handleSubmit}
        disabled={!file || loading}
        className={`mt-6 w-full py-3 rounded-xl font-semibold text-white transition-all duration-200
          ${file && !loading
            ? "bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            : "bg-gray-300 cursor-not-allowed"}
        `}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
            Processing PDF...
          </span>
        ) : "Upload & Process →"}
      </button>
    </div>
  );
};

export default Upload;