import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:8000",
});

export const uploadPDF = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await API.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const generateQuestions = async (config) => {
  const res = await API.post("/generate", config);
  return res.data;
};

export const evaluateAnswers = async (sessionId, answers) => {
  const res = await API.post("/evaluate", {
    session_id: sessionId,
    answers: answers,
  });
  return res.data;
};

export const getResults = async (sessionId) => {
  const res = await API.get(`/results/${sessionId}`);
  return res.data;
};